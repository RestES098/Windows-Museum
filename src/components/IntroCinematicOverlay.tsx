/**
 * Phase 6B-7: Collector's Final Cut — 60-Second, 10-Act Zero-Silence Cinematic Intro Overlay
 * "40 Years of Windows: A Living Symphony"
 * - Permanent Pause/Resume audio recovery via `IntroAudioSymphony` orthogonal gain gates
 *   (zero `ctx.suspend()` on pause!).
 * - Zero silent cold-load playback: when browser autoplay blocks initial AudioContext start,
 *   holds the clock cleanly at `00:00` behind a gallery-grade 1-click Cinema Launch Curtain;
 *   `Replay Intro` inside an active user gesture launches immediately with 0 curtain.
 * - SINGLE persistent master RAF loop (`playStateRef` explicit FSM, `e.stopPropagation()` +
 *   `data-intro-control="true"` on every control, pure deterministic `timeSec` text math).
 * - All 10 dedicated chapters (`1.0` -> `2026`, `00:00 / 01:00`) cleanly unclipped on desktop & mobile.
 * - Live `FA | EN` toggle; `1.35s` Dimensional Warp Portal Breakthrough (`0.45s` on Skip/Esc)
 *   dissolving straight into `WelcomeOverlay v5`.
 * - Zero Unicode emojis, zero raw dingbats, zero raw URLs, zero legacy version labels.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSimSetting } from '../kernel/registry';
import { useSystemSettings } from '../system/systemSettingsStore';
import { MicrosoftOfficialLogo } from './BrandEmblems';
import { IntroAudioSymphony, type SymphonyAudioState } from './intro/IntroAudioSymphony';
import { IntroCinemaCanvas } from './intro/IntroCinemaCanvas';
import {
  IntroHardwareProfiler,
  formatQualityBadgeLabel,
  type HardwareProfileSnapshot,
} from './intro/IntroHardwareProfiler';
import {
  DISSOLVE_DURATION,
  INTRO_ACTS,
  INTRO_WATCHED_KEY,
  SKIP_WARP_DURATION,
  TOTAL_INTRO_DURATION,
  clamp,
  easeOutExpo,
  formatIntroTime,
  getActAtTime,
  getDisplayYearLabel,
  smoothstep,
} from './intro/introActsData';
import { useRealismStore } from './realismStore';
import { openWelcomeGuide } from './WelcomeOverlay';

export interface IntroCinematicOverlayProps {
  isOpen?: boolean;
  onComplete?: () => void;
  onSkip?: () => void;
}

const CINEMA_Z = 12600;

const INTRO_HUD_CSS = `
@keyframes ic6-seal-sheen {
  0%, 70% { transform: translateX(-150%) skewX(-22deg); }
  100% { transform: translateX(280%) skewX(-22deg); }
}
@keyframes ic6-pill-pulse {
  0%, 100% { box-shadow: 0 0 18px rgba(56,189,248,0.35); }
  50% { box-shadow: 0 0 30px rgba(96,205,255,0.68); }
}
.ic6-seal-sheen { animation: ic6-seal-sheen 4s ease-in-out infinite; }
.ic6-unlock-pill { animation: ic6-pill-pulse 2.2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .ic6-seal-sheen, .ic6-unlock-pill { animation: none !important; }
}
`;

export const IntroCinematicOverlay: React.FC<IntroCinematicOverlayProps> = ({
  isOpen: isOpenProp,
  onComplete,
  onSkip,
}) => {
  const lang = useRealismStore((s) => s.lang);
  const setLang = useRealismStore((s) => s.setLang);
  const storeIntroOpen = useRealismStore((s) => s.introOpen);
  const setIntroOpen = useRealismStore((s) => s.setIntroOpen);
  const [globalMuted, setGlobalMuted] = useSimSetting<number>('Muted', 0);
  const [globalVolume] = useSimSetting<number>('Volume', 80);
  const { settings: sysSettings } = useSystemSettings();

  const profilerRef = useRef<IntroHardwareProfiler | null>(null);
  if (profilerRef.current === null && typeof window !== 'undefined') {
    profilerRef.current = new IntroHardwareProfiler();
  }
  const [profileSnap, setProfileSnap] = useState<HardwareProfileSnapshot>(() =>
    profilerRef.current
      ? profilerRef.current.getSnapshot()
      : {
          mode: 'auto',
          activeTier: 'cinema',
          ceilingTier: 'cinema',
          backend: 'webgl2',
          gpuLabel: 'WebGL2 GPU',
          isMobile: false,
          emaFrameMs: 16.6,
          config: {
            tier: 'cinema',
            shaderScale: 0.85,
            maxDpr: 1.15,
            octaves: 4,
            enableGpuBloom: true,
            enableChromatic: true,
            particleMultiplier: 0.82,
          },
        },
  );
  const [qualityTick, setQualityTick] = useState(0);

  const [firstVisitAutoOpen, setFirstVisitAutoOpen] = useState<boolean>(() => {
    if (isOpenProp !== undefined || typeof window === 'undefined') return false;
    try {
      return localStorage.getItem(INTRO_WATCHED_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [forcePlayAnyway, setForcePlayAnyway] = useState(false);
  const [localMuted, setLocalMuted] = useState<boolean>(() => globalMuted === 1);
  const [paused, setPaused] = useState(false);
  const [awaitingAudioGate, setAwaitingAudioGate] = useState(false);
  const [showAudioCurtain, setShowAudioCurtain] = useState(false);
  const [displayTime, setDisplayTime] = useState(0);
  const [audioState, setAudioState] = useState<SymphonyAudioState>('unavailable');
  const [dissolving, setDissolving] = useState(false);

  const isOpen = isOpenProp !== undefined ? isOpenProp : storeIntroOpen || firstVisitAutoOpen;
  const reducedMotion = sysSettings.reducedMotion || prefersReduced;
  const staticMode = reducedMotion && !forcePlayAnyway;
  const isPlaying = isOpen && !paused && !awaitingAudioGate && !staticMode && !dissolving;
  const isFa = lang === 'fa';

  // Authoritative explicit finite state machine + mutable refs for the single persistent clock
  const overlayElRef = useRef<HTMLDivElement | null>(null);
  const firstVisitSyncedRef = useRef<boolean>(false);
  const playStateRef = useRef<'awaiting_audio' | 'playing' | 'paused' | 'exiting' | 'closed'>('closed');
  const timeRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);
  const staticModeRef = useRef<boolean>(staticMode);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const localMutedRef = useRef<boolean>(localMuted);
  const exitProgressRef = useRef<number>(0);
  const exitStartMsRef = useRef<number>(-1);
  const exitDurationRef = useRef<number>(DISSOLVE_DURATION);
  const exitKindRef = useRef<'complete' | 'skip'>('complete');
  const exitFallbackTimerRef = useRef<number | null>(null);
  const symphonyRef = useRef<IntroAudioSymphony | null>(null);
  const canvasDrawRef = useRef<((nowMs: number) => void) | null>(null);
  const masterRafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const lastHudSyncMsRef = useRef<number>(0);
  const scrubbingRef = useRef<boolean>(false);

  isPausedRef.current = paused;
  staticModeRef.current = staticMode;
  reducedMotionRef.current = reducedMotion;
  localMutedRef.current = localMuted;

  const registerCanvasDraw = useCallback((fn: (nowMs: number) => void) => {
    canvasDrawRef.current = fn;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // One-time sync so WelcomeOverlay suppresses shortcuts on first visit (NEVER re-opens after close!)
  useEffect(() => {
    if (isOpenProp !== undefined) return;
    if (firstVisitAutoOpen && !firstVisitSyncedRef.current) {
      firstVisitSyncedRef.current = true;
      if (!storeIntroOpen) {
        setIntroOpen(true);
      }
    }
  }, [isOpenProp, firstVisitAutoOpen, storeIntroOpen, setIntroOpen]);

  // Sync mute & volume from global sim settings
  useEffect(() => {
    const m = globalMuted === 1;
    localMutedRef.current = m;
    setLocalMuted(m);
  }, [globalMuted]);

  useEffect(() => {
    symphonyRef.current?.setMuted(localMuted, timeRef.current);
  }, [localMuted]);

  useEffect(() => {
    symphonyRef.current?.setVolume(clamp((Number.isFinite(globalVolume) ? globalVolume : 80) / 100, 0, 1));
  }, [globalVolume]);

  const clearExitFallbackTimer = useCallback(() => {
    if (exitFallbackTimerRef.current !== null) {
      window.clearTimeout(exitFallbackTimerRef.current);
      exitFallbackTimerRef.current = null;
    }
  }, []);

  const cancelExitState = useCallback(() => {
    clearExitFallbackTimer();
    exitStartMsRef.current = -1;
    exitProgressRef.current = 0;
    if (overlayElRef.current) {
      overlayElRef.current.style.opacity = '1';
    }
    setDissolving(false);
    symphonyRef.current?.resetPortalGuard();
  }, [clearExitFallbackTimer]);

  const finishIntroImmediately = useCallback(
    (kind: 'complete' | 'skip') => {
      if (playStateRef.current === 'closed') return;
      playStateRef.current = 'closed';
      clearExitFallbackTimer();
      if (masterRafRef.current !== null) {
        window.cancelAnimationFrame(masterRafRef.current);
        masterRafRef.current = null;
      }
      try {
        localStorage.setItem(INTRO_WATCHED_KEY, '1');
      } catch {
        /* storage unavailable */
      }
      if (symphonyRef.current) {
        symphonyRef.current.dispose();
        symphonyRef.current = null;
      }
      exitStartMsRef.current = -1;
      exitProgressRef.current = 0;
      if (overlayElRef.current) {
        overlayElRef.current.style.opacity = '1';
      }
      openWelcomeGuide();
      setDissolving(false);
      setPaused(false);
      setAwaitingAudioGate(false);
      setShowAudioCurtain(false);
      setForcePlayAnyway(false);
      setFirstVisitAutoOpen(false);
      setIntroOpen(false);
      if (kind === 'skip') onSkip?.();
      else onComplete?.();
    },
    [clearExitFallbackTimer, onComplete, onSkip, setIntroOpen],
  );

  const beginDissolve = useCallback(
    (kind: 'complete' | 'skip') => {
      if (playStateRef.current === 'exiting' || playStateRef.current === 'closed') return;
      const warpSec = kind === 'skip' ? SKIP_WARP_DURATION : DISSOLVE_DURATION;
      playStateRef.current = 'exiting';
      isPausedRef.current = false;
      setPaused(false);
      setAwaitingAudioGate(false);
      setShowAudioCurtain(false);
      exitKindRef.current = kind;
      exitDurationRef.current = warpSec;
      exitStartMsRef.current = performance.now();
      exitProgressRef.current = 0;
      setDissolving(true);
      try {
        localStorage.setItem(INTRO_WATCHED_KEY, '1');
      } catch {
        /* storage unavailable */
      }
      // Mount WelcomeOverlay v5 immediately behind the opening Dimensional Warp Portal
      openWelcomeGuide();
      if (!localMutedRef.current) {
        symphonyRef.current?.triggerPortalBreakthrough(warpSec);
      }
      clearExitFallbackTimer();
      const backupMs = reducedMotionRef.current ? 140 : Math.round(warpSec * 1000) + 220;
      exitFallbackTimerRef.current = window.setTimeout(() => {
        exitFallbackTimerRef.current = null;
        if (playStateRef.current === 'exiting') {
          finishIntroImmediately(kind);
        }
      }, backupMs);
    },
    [clearExitFallbackTimer, finishIntroImmediately],
  );

  const cycleQualityTier = useCallback((e?: React.SyntheticEvent) => {
    if (e) e.stopPropagation();
    const prof = profilerRef.current;
    if (!prof) return;
    const next = prof.cycleMode();
    setProfileSnap(next);
    setQualityTick((v) => v + 1);
  }, []);

  const beginFromAudioCurtain = useCallback(
    (e?: React.SyntheticEvent) => {
      if (e) e.stopPropagation();
      if (playStateRef.current !== 'awaiting_audio') return;
      // Execute unlockSync SYNCHRONOUSLY inside DOM click/keydown gesture for Safari/iOS/Chrome/Firefox
      localMutedRef.current = false;
      setLocalMuted(false);
      setGlobalMuted(0);
      const sym = symphonyRef.current;
      if (sym) {
        void sym.unlockSync(0, true).then((st) => {
          setAudioState(st);
        });
      }
      timeRef.current = 0;
      lastTsRef.current = performance.now();
      playStateRef.current = 'playing';
      isPausedRef.current = false;
      setPaused(false);
      setAwaitingAudioGate(false);
      setShowAudioCurtain(false);
      setDisplayTime(0);
    },
    [setGlobalMuted],
  );

  const togglePause = useCallback(
    (e?: React.SyntheticEvent) => {
      if (e) e.stopPropagation();
      if (playStateRef.current === 'closed' || playStateRef.current === 'awaiting_audio') return;

      // Cancelling an active exit/warp via Pause drops cleanly into paused inspection
      if (playStateRef.current === 'exiting') {
        cancelExitState();
        playStateRef.current = 'paused';
        isPausedRef.current = true;
        setPaused(true);
        symphonyRef.current?.pause();
        setDisplayTime(timeRef.current);
        canvasDrawRef.current?.(performance.now());
        return;
      }

      if (staticModeRef.current) {
        setForcePlayAnyway(true);
        staticModeRef.current = false;
        playStateRef.current = 'playing';
        isPausedRef.current = false;
        setPaused(false);
        lastTsRef.current = performance.now();
        if (!localMutedRef.current && symphonyRef.current) {
          if (symphonyRef.current.getState() === 'suspended') {
            void symphonyRef.current.unlockSync(timeRef.current, false).then((st) => setAudioState(st));
          } else {
            symphonyRef.current.resume(timeRef.current);
          }
        }
        return;
      }

      if (playStateRef.current === 'playing' || !isPausedRef.current) {
        playStateRef.current = 'paused';
        isPausedRef.current = true;
        setPaused(true);
        symphonyRef.current?.pause();
        setDisplayTime(timeRef.current);
        canvasDrawRef.current?.(performance.now());
      } else {
        // Resuming at very end restarts cleanly from 00:00
        if (timeRef.current >= TOTAL_INTRO_DURATION - DISSOLVE_DURATION - 0.15) {
          timeRef.current = 0;
          setDisplayTime(0);
        }
        cancelExitState();
        playStateRef.current = 'playing';
        isPausedRef.current = false;
        setPaused(false);
        lastTsRef.current = performance.now();
        if (!localMutedRef.current && symphonyRef.current) {
          symphonyRef.current.resume(timeRef.current);
          if (symphonyRef.current.getState() === 'suspended') {
            void symphonyRef.current.unlockSync(timeRef.current, false).then((st) => setAudioState(st));
          }
        }
      }
    },
    [cancelExitState],
  );

  const handleAudioButtonClick = useCallback(
    (e?: React.SyntheticEvent) => {
      if (e) e.stopPropagation();
      const sym = symphonyRef.current;
      // If unmuted yet browser suspended autoplay: FIRST CLICK unlocks & starts audio (NEVER mutes!)
      if (!localMutedRef.current && sym && sym.getState() !== 'running') {
        void sym.unlockSync(timeRef.current, true).then((st) => {
          setAudioState(st);
        });
        return;
      }
      const next = !localMutedRef.current;
      localMutedRef.current = next;
      setLocalMuted(next);
      setGlobalMuted(next ? 1 : 0);
      if (next) {
        sym?.setMuted(true);
      } else if (sym) {
        if (sym.getState() !== 'running') {
          void sym.unlockSync(timeRef.current, true).then((st) => {
            setAudioState(st);
          });
        } else {
          sym.setMuted(false, timeRef.current);
        }
      }
    },
    [setGlobalMuted],
  );

  const handleSeek = useCallback(
    (sec: number) => {
      if (playStateRef.current === 'closed' || playStateRef.current === 'awaiting_audio') return;
      const clamped = clamp(sec, 0, TOTAL_INTRO_DURATION - 0.15);
      if (clamped < TOTAL_INTRO_DURATION - DISSOLVE_DURATION && playStateRef.current === 'exiting') {
        cancelExitState();
        playStateRef.current = isPausedRef.current ? 'paused' : 'playing';
      } else if (playStateRef.current === 'exiting') {
        cancelExitState();
        playStateRef.current = 'paused';
        isPausedRef.current = true;
        setPaused(true);
      }
      timeRef.current = clamped;
      lastTsRef.current = performance.now();
      setDisplayTime(clamped);

      const sym = symphonyRef.current;
      if (sym) {
        if (!isPausedRef.current && !localMutedRef.current && sym.getState() === 'suspended') {
          void sym.unlockSync(clamped, false).then((st) => setAudioState(st));
        } else {
          sym.seekTo(clamped, isPausedRef.current || localMutedRef.current);
        }
      }
      canvasDrawRef.current?.(performance.now());
    },
    [cancelExitState],
  );

  const stepChapter = useCallback(
    (delta: number) => {
      const cur = getActAtTime(timeRef.current).index;
      const targetIdx = clamp(cur + delta, 0, INTRO_ACTS.length - 1);
      handleSeek(INTRO_ACTS[targetIdx].startSec);
    },
    [handleSeek],
  );

  // Initialize / dispose IntroAudioSymphony & reset FSM strictly on open/close
  useEffect(() => {
    if (!isOpen) {
      playStateRef.current = 'closed';
      clearExitFallbackTimer();
      if (masterRafRef.current !== null) {
        window.cancelAnimationFrame(masterRafRef.current);
        masterRafRef.current = null;
      }
      if (symphonyRef.current) {
        symphonyRef.current.dispose();
        symphonyRef.current = null;
      }
      timeRef.current = 0;
      isPausedRef.current = false;
      exitProgressRef.current = 0;
      exitStartMsRef.current = -1;
      lastTsRef.current = null;
      if (overlayElRef.current) overlayElRef.current.style.opacity = '1';
      setDisplayTime(0);
      setPaused(false);
      setAwaitingAudioGate(false);
      setShowAudioCurtain(false);
      setDissolving(false);
      setForcePlayAnyway(false);
      return;
    }

    // Fresh Replay / First-Visit state reset
    let cancelled = false;
    timeRef.current = 0;
    isPausedRef.current = false;
    exitProgressRef.current = 0;
    exitStartMsRef.current = -1;
    lastTsRef.current = performance.now();
    if (overlayElRef.current) overlayElRef.current.style.opacity = '1';
    setDisplayTime(0);
    setPaused(false);
    setDissolving(false);

    const sym = new IntroAudioSymphony(
      globalMuted === 1,
      clamp((Number.isFinite(globalVolume) ? globalVolume : 80) / 100, 0, 1),
    );
    symphonyRef.current = sym;
    const initSt = sym.init();
    setAudioState(initSt);

    if (staticModeRef.current) {
      playStateRef.current = 'paused';
      setAwaitingAudioGate(false);
      setShowAudioCurtain(false);
    } else if (globalMuted === 1 || initSt === 'running' || initSt === 'unavailable') {
      // Active user gesture (e.g. Replay Intro) or explicit mute -> 0ms launch, ZERO curtain!
      playStateRef.current = 'playing';
      lastTsRef.current = performance.now();
      setAwaitingAudioGate(false);
      setShowAudioCurtain(false);
    } else {
      // Cold first visit with suspended AudioContext -> hold clock at 00:00 while checking autoplay
      playStateRef.current = 'awaiting_audio';
      setAwaitingAudioGate(true);
      setShowAudioCurtain(false);
      void sym.tryAutoStart(0).then((resState) => {
        if (cancelled || playStateRef.current !== 'awaiting_audio') return;
        setAudioState(resState);
        if (resState === 'running' || resState === 'unavailable') {
          playStateRef.current = 'playing';
          lastTsRef.current = performance.now();
          setAwaitingAudioGate(false);
          setShowAudioCurtain(false);
        } else {
          setShowAudioCurtain(true);
        }
      });
    }

    return () => {
      cancelled = true;
      clearExitFallbackTimer();
      sym.dispose();
      if (symphonyRef.current === sym) symphonyRef.current = null;
    };
    // Initialize fresh session strictly per open/close transition
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Fallback browser autoplay unlock during active playback (never intercepts the Launch Curtain)
  useEffect(() => {
    if (!isOpen || localMuted || audioState === 'running' || awaitingAudioGate) return;
    const tryUnlock = (ev: Event) => {
      const target = ev.target as Element | null;
      if (target?.closest?.('[data-intro-control="true"]')) return;
      if (
        isPausedRef.current ||
        localMutedRef.current ||
        playStateRef.current === 'closed' ||
        playStateRef.current === 'awaiting_audio'
      ) {
        return;
      }
      const sym = symphonyRef.current;
      if (!sym) return;
      void sym.unlockSync(timeRef.current, false).then((st) => {
        setAudioState(st);
      });
    };
    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('keydown', tryUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('keydown', tryUnlock);
    };
  }, [isOpen, localMuted, audioState, awaitingAudioGate]);

  // SINGLE PERSISTENT MASTER CLOCK RAF LOOP driven purely by explicit playStateRef
  useEffect(() => {
    if (!isOpen) return;

    lastTsRef.current = performance.now();
    lastHudSyncMsRef.current = 0;

    const tick = (now: number) => {
      if (playStateRef.current === 'closed') {
        masterRafRef.current = null;
        return;
      }

      const rawDt = lastTsRef.current === null ? 0 : (now - lastTsRef.current) / 1000;
      lastTsRef.current = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (playStateRef.current === 'exiting' && exitStartMsRef.current >= 0) {
        const dp = clamp((now - exitStartMsRef.current) / (exitDurationRef.current * 1000), 0, 1);
        exitProgressRef.current = dp;
        if (overlayElRef.current) {
          overlayElRef.current.style.opacity = String(1 - smoothstep(0.65, 1.0, dp));
        }
        if (!document.hidden) {
          canvasDrawRef.current?.(now);
        }
        if (dp >= 1) {
          masterRafRef.current = null;
          finishIntroImmediately(exitKindRef.current);
          return;
        }
        masterRafRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (playStateRef.current === 'playing' && !isPausedRef.current && !document.hidden && !staticModeRef.current) {
        const nextT = Math.min(TOTAL_INTRO_DURATION, timeRef.current + dt);
        timeRef.current = nextT;
        symphonyRef.current?.updateTime(nextT);

        // Trigger 1.35s Dimensional Warp Portal Breakthrough at 58.65s -> 60.0s
        if (nextT >= TOTAL_INTRO_DURATION - DISSOLVE_DURATION) {
          setDisplayTime(nextT);
          beginDissolve('complete');
        } else if (now - lastHudSyncMsRef.current >= 50) {
          lastHudSyncMsRef.current = now;
          setDisplayTime(nextT);
        }
      }

      // Always render current frame (even while paused!) so emblems & artifacts never vanish
      if (!document.hidden) {
        canvasDrawRef.current?.(now);
      }

      masterRafRef.current = window.requestAnimationFrame(tick);
    };

    const onVis = () => {
      if (document.hidden) {
        symphonyRef.current?.pause();
      } else {
        lastTsRef.current = performance.now();
        if (
          playStateRef.current === 'playing' &&
          !isPausedRef.current &&
          !staticModeRef.current &&
          !localMutedRef.current
        ) {
          symphonyRef.current?.resume(timeRef.current);
        }
        canvasDrawRef.current?.(performance.now());
      }
    };

    masterRafRef.current = window.requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', onVis);

    return () => {
      if (masterRafRef.current !== null) {
        window.cancelAnimationFrame(masterRafRef.current);
        masterRafRef.current = null;
      }
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [isOpen, finishIntroImmediately, beginDissolve]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (playStateRef.current === 'awaiting_audio') {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          beginDissolve('skip');
        } else if (e.key === ' ' || e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          beginFromAudioCurtain();
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        beginDissolve('skip');
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        togglePause();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleAudioButtonClick();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepChapter(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepChapter(-1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, beginDissolve, beginFromAudioCurtain, togglePause, handleAudioButtonClick, stepChapter]);

  if (!isOpen || typeof document === 'undefined') return null;

  const activeAct = getActAtTime(displayTime);
  const yearLabel = getDisplayYearLabel(displayTime);
  const progressPct = clamp((displayTime / TOTAL_INTRO_DURATION) * 100, 0, 100);
  const isFinale = activeAct.index === 9;
  const finaleRevealed = staticMode || displayTime >= 53.55;
  const audioNeedsUnlock = !localMuted && audioState !== 'running';

  // 100% deterministic editorial text visibility computed purely from `displayTime`
  const actLocal = Math.max(0, displayTime - activeAct.startSec);
  const textIn = staticMode ? 1 : easeOutExpo(clamp(actLocal / 0.55, 0, 1));
  const textOut =
    staticMode || isFinale ? 1 : 1 - smoothstep(activeAct.endSec - 0.35, activeAct.endSec, displayTime);
  const textAlpha = clamp(Math.min(textIn, textOut), 0, 1);
  const textShiftY = staticMode ? 0 : (1 - textIn) * 14;

  const finaleIn = staticMode ? 1 : easeOutExpo(clamp((displayTime - 53.55) / 0.8, 0, 1));
  const finaleShiftY = staticMode ? 0 : (1 - finaleIn) * 12;

  const scrubFromClientX = (track: HTMLDivElement, clientX: number) => {
    const r = track.getBoundingClientRect();
    const frac = clamp((clientX - r.left) / Math.max(1, r.width), 0, 1);
    handleSeek(frac * TOTAL_INTRO_DURATION);
  };

  const hideHud = dissolving || awaitingAudioGate;
  const hudFadeStyle: React.CSSProperties = {
    opacity: hideHud ? 0 : 1,
    transition: dissolving ? 'opacity 240ms ease-out' : undefined,
    pointerEvents: hideHud ? 'none' : undefined,
  };

  return createPortal(
    <div
      ref={overlayElRef}
      role="dialog"
      aria-modal="true"
      aria-label={isFa ? 'فیلم معرفی موزه ویندوز' : 'Windows Museum Cinematic Intro'}
      data-testid="intro-cinematic-overlay"
      data-std-cursor="true"
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 h-[100dvh] w-screen bg-[#050815] text-slate-100 flex flex-col justify-between overflow-hidden select-none"
      style={{
        zIndex: CINEMA_Z,
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, Segoe UI, system-ui, sans-serif'
          : 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
      }}
    >
      <style>{INTRO_HUD_CSS}</style>

      {/* Full-Bleed Hybrid WebGL2 + High-DPI Sculpted Foreground Cinema Canvas */}
      <IntroCinemaCanvas
        timeRef={timeRef}
        dissolveProgressRef={exitProgressRef}
        reducedMotion={staticMode}
        isPaused={paused || awaitingAudioGate}
        staticTimeSec={staticMode ? Math.max(activeAct.startSec + 2.2, displayTime) : undefined}
        profiler={profilerRef.current ?? undefined}
        qualityTick={qualityTick}
        onRegisterDraw={registerCanvasDraw}
        onProfileChange={setProfileSnap}
      />

      {/* Sleek Gallery-Grade 1-Click Audio Launch Curtain (Cold First Visit When Autoplay Blocked) */}
      {showAudioCurtain && awaitingAudioGate && !dissolving && !staticMode && (
        <div
          data-intro-control="true"
          data-testid="intro-audio-launch-curtain"
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-40 flex flex-col items-center justify-center px-5 py-8 text-center bg-[#050815]/58 backdrop-blur-[3px]"
        >
          <div className="max-w-xl flex flex-col items-center gap-4">
            {/* Luminous 4-Pane Collector Crest */}
            <div
              className="w-16 h-16 rounded-2xl border border-sky-300/45 bg-slate-950/65 backdrop-blur-md flex items-center justify-center"
              style={{
                boxShadow: '0 0 42px rgba(34,211,238,0.28), inset 0 1px 0 rgba(255,255,255,0.25)',
              }}
            >
              <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                <rect x="4" y="4" width="12.5" height="12.5" rx="2" fill="#F25022" />
                <rect x="19.5" y="4" width="12.5" height="12.5" rx="2" fill="#7FBA00" />
                <rect x="4" y="19.5" width="12.5" height="12.5" rx="2" fill="#00A4EF" />
                <rect x="19.5" y="19.5" width="12.5" height="12.5" rx="2" fill="#FFB900" />
              </svg>
            </div>

            <div className="flex flex-col items-center gap-2">
              <span
                className="relative overflow-hidden px-3.5 py-0.5 rounded-full border text-[10.5px] font-bold tracking-[0.14em] uppercase text-white whitespace-nowrap"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(56,189,248,0.34), rgba(15,23,42,0.9) 58%, rgba(251,191,36,0.3))',
                  borderColor: 'rgba(125,211,252,0.82)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.4), 0 0 20px rgba(56,189,248,0.32)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="ic6-seal-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/38 to-transparent"
                />
                <span className="relative z-10">
                  {isFa ? 'نسخه کلکسیونی' : "Collector's Edition"}
                </span>
              </span>

              <h1
                className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight"
                style={{ textShadow: '0 6px 32px rgba(0,0,0,0.92)' }}
              >
                {isFa ? 'موزه ویندوز' : 'Windows Museum'}
              </h1>

              <p
                className="text-xs sm:text-sm text-sky-100/90 max-w-md leading-relaxed"
                style={{ textShadow: '0 2px 14px rgba(0,0,0,0.9)' }}
              >
                {isFa
                  ? '۱۹۸۵ تا ۲۰۲۶ · فیلم زنده ۶۰ثانیه‌ای با سمفونی صوتی'
                  : '1985–2026 · 60-Second Interactive WebGL2 & Web Audio Symphony'}
              </p>
            </div>

            <button
              type="button"
              data-intro-control="true"
              data-testid="intro-begin-symphony-btn"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={beginFromAudioCurtain}
              className="ic6-unlock-pill mt-1 px-6 sm:px-7 py-3 rounded-2xl text-sm sm:text-[15px] font-bold text-white cursor-pointer transition-all hover:brightness-115 active:scale-[0.985] inline-flex items-center gap-2.5"
              style={{
                background: 'linear-gradient(135deg, #0284C7 0%, #2563EB 52%, #4F46E5 100%)',
                boxShadow: '0 10px 36px rgba(56,189,248,0.52), inset 0 1px 0 rgba(255,255,255,0.48)',
                border: '1px solid rgba(125,211,252,0.88)',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true" className="shrink-0">
                <polygon points="2.2,1.2 10.6,6 2.2,10.8" />
              </svg>
              <span>
                {isFa ? 'آغاز سمفونی ۴۰ساله (با صدا)' : 'Begin 40-Year Symphony (With Audio)'}
              </span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1" data-intro-control="true">
              <button
                type="button"
                data-intro-control="true"
                data-testid="intro-curtain-skip-btn"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  beginDissolve('skip');
                }}
                className="h-7 px-3.5 rounded-full bg-slate-950/75 hover:bg-white/15 border border-white/25 text-slate-200 hover:text-white text-[11px] font-semibold backdrop-blur-md cursor-pointer transition-colors"
              >
                {isFa ? 'ورود مستقیم به موزه (Esc)' : 'Skip to Museum (Esc)'}
              </button>

              <div
                dir="ltr"
                data-intro-control="true"
                className="inline-flex p-0.5 rounded-full bg-slate-950/75 border border-white/20 text-[10px] backdrop-blur-md"
              >
                <button
                  type="button"
                  data-intro-control="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLang('fa');
                  }}
                  className={`px-2.5 py-0.5 rounded-full cursor-pointer transition-colors ${
                    isFa ? 'bg-sky-500 text-white font-bold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  FA
                </button>
                <button
                  type="button"
                  data-intro-control="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLang('en');
                  }}
                  className={`px-2.5 py-0.5 rounded-full cursor-pointer transition-colors ${
                    !isFa ? 'bg-sky-500 text-white font-bold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <div className="text-[10.5px] font-mono text-slate-300/75 tracking-wide">
              {isFa ? 'کلید Space یا Enter برای شروع' : 'Space / Enter to begin'}
            </div>
          </div>
        </div>
      )}

      {/* Seamless Bottom Gradient Veil for Borderless Typography Readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%] z-10 bg-gradient-to-t from-[#050815]/96 via-[#050815]/60 to-transparent"
        style={hudFadeStyle}
      />

      {/* Sleek 1px Top Cinema Specular Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-20 h-[1px] w-full shrink-0"
        style={{
          background: `linear-gradient(90deg, transparent, ${activeAct.accentHex}99, transparent)`,
        }}
      />

      {/* Compact Top Glass Header HUD */}
      <header
        data-intro-control="true"
        style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top, 0px))', ...hudFadeStyle }}
        className="relative z-20 px-3 sm:px-6 pb-1 flex items-center justify-between gap-2 flex-nowrap shrink-0"
      >
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-950/60 border border-white/15 backdrop-blur-md shadow-md min-w-0">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                background: activeAct.accentHex,
                boxShadow: `0 0 10px ${activeAct.accentHex}`,
              }}
            />
            <span className="hidden sm:inline text-[10.5px] font-bold tracking-[0.18em] uppercase text-slate-100 whitespace-nowrap">
              {isFa ? 'موزه ویندوز · ۱۹۸۵ تا ۲۰۲۶' : 'WINDOWS MUSEUM · 1985–2026'}
            </span>
          </div>
          <span
            dir="ltr"
            data-testid="intro-live-year"
            className="px-2.5 py-0.5 rounded-full bg-slate-950/80 border border-white/25 backdrop-blur-md font-mono text-xs sm:text-sm font-black tabular-nums text-white whitespace-nowrap shadow-lg"
          >
            {yearLabel}
          </span>
          {paused && !staticMode && (
            <span
              data-testid="intro-paused-pill"
              className="px-2.5 py-0.5 rounded-full bg-slate-950/85 border border-amber-400/70 text-[9.5px] font-bold text-amber-200 uppercase tracking-wider whitespace-nowrap backdrop-blur-md shadow-lg"
            >
              {isFa ? 'متوقف' : 'Paused'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0" dir="ltr" data-intro-control="true">
          <button
            type="button"
            data-intro-control="true"
            data-testid="intro-quality-toggle"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={cycleQualityTier}
            title={`GPU: ${profileSnap.gpuLabel} | ${profileSnap.backend.toUpperCase()} | ~${Math.round(1000 / Math.max(1, profileSnap.emaFrameMs))} fps (${profileSnap.emaFrameMs.toFixed(1)} ms) — Click to cycle Auto / Ultra / Cinema / Smooth`}
            className="hidden sm:inline-flex h-7 px-2 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-sky-400/35 text-[9.5px] font-mono font-bold text-sky-200 backdrop-blur-md items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shadow-md"
          >
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{
                background:
                  profileSnap.backend === 'canvas2d'
                    ? '#94A3B8'
                    : profileSnap.activeTier === 'ultra'
                      ? '#38BDF8'
                      : profileSnap.activeTier === 'cinema'
                        ? '#34D399'
                        : '#FBBF24',
              }}
            />
            <span>{formatQualityBadgeLabel(profileSnap)}</span>
          </button>
          <div
            data-intro-control="true"
            className="inline-flex p-0.5 rounded-full bg-slate-950/75 border border-white/20 text-[10px] backdrop-blur-md"
          >
            <button
              type="button"
              data-intro-control="true"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setLang('fa');
              }}
              className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                isFa ? 'bg-sky-500 text-white font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              FA
            </button>
            <button
              type="button"
              data-intro-control="true"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setLang('en');
              }}
              className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                !isFa ? 'bg-sky-500 text-white font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            data-intro-control="true"
            data-testid="intro-audio-toggle"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleAudioButtonClick}
            aria-label={
              audioNeedsUnlock
                ? isFa
                  ? 'فعال‌سازی صدا'
                  : 'Enable Audio'
                : localMuted
                  ? isFa
                    ? 'وصل صدا'
                    : 'Unmute Symphony'
                  : isFa
                    ? 'قطع صدا'
                    : 'Mute Symphony'
            }
            className={`h-7 px-2.5 rounded-full border backdrop-blur-md inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              audioNeedsUnlock
                ? 'ic6-unlock-pill bg-sky-500/28 border-sky-300/75 text-white hover:bg-sky-500/40'
                : localMuted
                  ? 'bg-slate-950/75 border-white/20 text-slate-300 hover:text-white'
                  : 'bg-emerald-500/22 border-emerald-400/55 text-emerald-100'
            }`}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 6.5h2.2l3-2.5v8l-3-2.5H3V6.5Z" />
              {localMuted ? (
                <path d="M11 6l3 4M14 6l-3 4" />
              ) : audioNeedsUnlock ? (
                <path d="M11 5.3a3.6 3.6 0 0 1 0 5.4M12.9 3.6a6 6 0 0 1 0 8.8" />
              ) : (
                <path d="M11 5.3a3.6 3.6 0 0 1 0 5.4" />
              )}
            </svg>
            <span className={audioNeedsUnlock ? 'inline' : 'hidden md:inline'}>
              {audioNeedsUnlock
                ? isFa
                  ? 'فعال‌سازی صدا'
                  : 'Enable Audio'
                : localMuted
                  ? isFa
                    ? 'بی‌صدا'
                    : 'Muted'
                  : isFa
                    ? 'صدا'
                    : 'Audio'}
            </span>
          </button>

          <button
            type="button"
            data-intro-control="true"
            data-testid="intro-play-toggle"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={togglePause}
            aria-label={isPlaying ? 'Pause Intro' : 'Play Intro'}
            className="h-7 w-7 rounded-full bg-slate-950/75 hover:bg-white/15 border border-white/20 text-slate-100 backdrop-blur-md inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            {isPlaying ? (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <rect x="2.2" y="2" width="2.6" height="8" />
                <rect x="7.2" y="2" width="2.6" height="8" />
              </svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <polygon points="3,1.8 10,6 3,10.2" />
              </svg>
            )}
          </button>

          <button
            type="button"
            data-intro-control="true"
            data-testid="intro-skip-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              beginDissolve('skip');
            }}
            className="h-7 px-3 rounded-full bg-white/12 hover:bg-white/25 border border-white/30 text-white text-[10.5px] font-bold backdrop-blur-md inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
          >
            <span>{isFa ? 'رد کردن · Esc' : 'Skip · Esc'}</span>
          </button>
        </div>
      </header>

      {/* Borderless Lower-Third Editorial Stage / Clean Lower-Band Act 10 Reveal */}
      <main
        style={hudFadeStyle}
        className="relative z-20 flex-1 min-h-0 flex flex-col items-center justify-end px-4 sm:px-8 pb-2 sm:pb-3 pointer-events-none"
      >
        {isFinale && finaleRevealed ? (
          <div
            data-testid="intro-finale-reveal"
            className="pointer-events-auto flex flex-col items-center text-center max-w-2xl space-y-2"
            style={{
              opacity: finaleIn,
              transform: `translateY(${finaleShiftY}px) scale(${0.985 + finaleIn * 0.015})`,
            }}
          >
            <div className="flex flex-col items-center text-center gap-1.5">
              <span
                className="relative overflow-hidden px-3.5 py-0.5 rounded-full border text-[11px] sm:text-xs font-bold tracking-[0.12em] uppercase text-white whitespace-nowrap"
                style={{
                  background: 'linear-gradient(135deg, rgba(56,189,248,0.34), rgba(15,23,42,0.9) 58%, rgba(251,191,36,0.3))',
                  borderColor: 'rgba(125,211,252,0.82)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.42), 0 0 22px rgba(56,189,248,0.38)',
                }}
              >
                {!staticMode && (
                  <span
                    aria-hidden="true"
                    className="ic6-seal-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/38 to-transparent"
                  />
                )}
                <span className="relative z-10">
                  {isFa ? 'نسخه کلکسیونی' : "Collector's Edition"}
                </span>
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white text-center leading-tight drop-shadow-[0_6px_30px_rgba(0,0,0,0.92)]">
                {isFa ? 'موزه ویندوز' : 'Windows Museum'}
              </h1>
            </div>

            <div
              dir="ltr"
              className="px-3 py-0.5 rounded-full bg-slate-950/75 border border-white/18 text-[10.5px] sm:text-xs font-mono text-sky-100 backdrop-blur-md"
            >
              {isFa
                ? '۹ نسل · ۱۱ ویرایش · 320+ ماژول · 100% کد خالص'
                : '9 Eras · 11 Editions · 320+ Modules · 100% Pure Code'}
            </div>

            <div className="text-xs sm:text-sm font-semibold text-amber-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              {isFa
                ? 'طراحی و مهندسی توسط حسین اسلامی'
                : 'Curated & Engineered by Hossein Eslami'}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
              <button
                type="button"
                data-intro-control="true"
                data-testid="intro-enter-now-btn"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  beginDissolve('complete');
                }}
                className="px-6 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer transition-all hover:brightness-110 inline-flex items-center gap-2"
                style={{
                  background: 'linear-gradient(135deg, #0284C7 0%, #2563EB 52%, #4F46E5 100%)',
                  boxShadow: '0 8px 30px rgba(56,189,248,0.48), inset 0 1px 0 rgba(255,255,255,0.45)',
                  border: '1px solid rgba(125,211,252,0.8)',
                }}
              >
                <span>{isFa ? 'ورود به موزه' : 'Enter Museum Now'}</span>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={isFa ? 'M10 3.5L5.5 8 10 12.5' : 'M6 3.5L10.5 8 6 12.5'} />
                </svg>
              </button>

              {staticMode && (
                <button
                  type="button"
                  data-intro-control="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setForcePlayAnyway(true);
                    handleSeek(0);
                  }}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-xs font-semibold text-white cursor-pointer"
                >
                  {isFa ? 'پخش فیلم ۶۰ فریم' : 'Play Film Anyway'}
                </button>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 text-[10px] text-slate-300/90 pt-0.5">
              <MicrosoftOfficialLogo size={14} className="shrink-0" />
              <span>
                {isFa
                  ? '© مایکروسافت · شبیه‌سازی آموزشی مستقل'
                  : '© Microsoft Corporation · Independent Educational Simulation'}
              </span>
            </div>
          </div>
        ) : !isFinale ? (
          <div
            className="flex flex-col items-center text-center max-w-3xl space-y-1.5"
            style={{ opacity: textAlpha, transform: `translateY(${textShiftY}px)` }}
          >
            <div
              aria-hidden="true"
              className="w-24 sm:w-36 h-[1px] mb-0.5"
              style={{
                background: `linear-gradient(90deg, transparent, ${activeAct.accentHex}, transparent)`,
                boxShadow: `0 0 12px ${activeAct.accentHex}`,
              }}
            />

            <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-slate-950/80 border border-white/25 backdrop-blur-md shadow-lg text-[10px] sm:text-[11px] font-bold tracking-wide text-white">
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{
                  background: activeAct.accentHex,
                  boxShadow: `0 0 8px ${activeAct.accentHex}`,
                }}
              />
              <span dir="ltr" className="font-mono text-[#E0F2FE]">
                {isFa ? activeAct.yearBadgeFa : activeAct.yearBadgeEn}
              </span>
              <span className="opacity-45">·</span>
              <span className="text-white">{isFa ? activeAct.eraLabelFa : activeAct.eraLabelEn}</span>
            </div>

            <h1
              className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white"
              style={{ textShadow: '0 4px 28px rgba(0,0,0,0.92), 0 1px 6px rgba(0,0,0,0.85)' }}
            >
              {isFa ? activeAct.titleFa : activeAct.titleEn}
            </h1>

            <p
              className="text-xs sm:text-[15px] text-slate-100/95 leading-relaxed max-w-2xl"
              style={{ textShadow: '0 2px 16px rgba(0,0,0,0.92)' }}
            >
              {isFa ? activeAct.captionFa : activeAct.captionEn}
            </p>

            <div
              dir="ltr"
              className="hidden sm:inline-block text-[10px] font-mono tracking-[0.08em] text-sky-200/90"
              style={{ textShadow: '0 2px 10px rgba(0,0,0,0.95)' }}
            >
              {isFa ? activeAct.milestoneFa : activeAct.milestoneEn}
            </div>
          </div>
        ) : null}

      </main>

      {/* Compact Unclipped Bottom Glass Scrubber & ALL 10 Chapter Buttons */}
      <footer
        data-intro-control="true"
        className="relative z-20 px-3 sm:px-6 pt-1.5 pb-2.5 sm:pb-3 space-y-1.5 shrink-0"
        style={{ paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom, 0px))', ...hudFadeStyle }}
      >
        <div className="max-w-5xl mx-auto flex items-center gap-3" dir="ltr" data-intro-control="true">
          <span className="font-mono text-[10px] sm:text-[10.5px] text-slate-300 tabular-nums shrink-0 w-10 text-end">
            {formatIntroTime(displayTime)}
          </span>

          <div
            role="slider"
            tabIndex={0}
            data-intro-control="true"
            aria-label="Intro Timeline Scrubber"
            aria-valuemin={0}
            aria-valuemax={TOTAL_INTRO_DURATION}
            aria-valuenow={Math.round(displayTime)}
            onPointerDown={(e) => {
              e.stopPropagation();
              scrubbingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              scrubFromClientX(e.currentTarget, e.clientX);
            }}
            onPointerMove={(e) => {
              if (!scrubbingRef.current) return;
              e.stopPropagation();
              scrubFromClientX(e.currentTarget, e.clientX);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              scrubbingRef.current = false;
            }}
            className="relative flex-1 h-4 flex items-center cursor-pointer"
          >
            <div className="relative w-full h-1.5 rounded-full bg-white/16 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${progressPct}%`,
                  background: `linear-gradient(90deg, #22D3EE, ${activeAct.accentHex}, #FBBF24)`,
                  boxShadow: `0 0 12px ${activeAct.accentHex}`,
                }}
              />
            </div>
            <span
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border border-sky-300 shadow-[0_0_10px_#38BDF8]"
              style={{ left: `${progressPct}%` }}
            />
          </div>

          <span className="font-mono text-[10px] sm:text-[10.5px] text-slate-400 tabular-nums shrink-0 w-10">
            {formatIntroTime(TOTAL_INTRO_DURATION)}
          </span>
        </div>

        <div
          dir="ltr"
          data-intro-control="true"
          data-testid="intro-chapter-rail"
          className="max-w-5xl mx-auto grid grid-cols-5 sm:grid-cols-10 gap-1"
        >
          {INTRO_ACTS.map((act) => {
            const active = activeAct.index === act.index;
            return (
              <button
                key={act.id}
                type="button"
                data-intro-control="true"
                data-testid={`intro-chapter-${act.index}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSeek(act.startSec);
                }}
                title={`${isFa ? act.eraLabelFa : act.eraLabelEn} — ${isFa ? act.titleFa : act.titleEn}`}
                className={`px-1 py-1 rounded-lg border text-[9px] sm:text-[10px] font-bold cursor-pointer transition-colors whitespace-nowrap overflow-hidden ${
                  active
                    ? 'text-white'
                    : 'bg-slate-950/60 border-white/15 text-slate-300 hover:text-white hover:border-white/35'
                }`}
                style={
                  active
                    ? {
                        background: `${act.accentHex}34`,
                        borderColor: `${act.accentHex}90`,
                        boxShadow: `0 0 12px ${act.accentHex}35`,
                      }
                    : undefined
                }
              >
                {isFa ? act.chapterShortFa : act.chapterShortEn}
              </button>
            );
          })}
        </div>
      </footer>
    </div>,
    document.body,
  );
};
