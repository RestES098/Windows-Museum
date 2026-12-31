/**
 * Phase 5F-2A-Final: Authentic Windows 95 / 98 SE Shut Down Experience
 * - Classic dithered checkerboard modal with 3 radio options:
 *   1. Shut down the computer -> mute-safe chime -> orange-on-black
 *      "It is now safe to turn off your computer." + Power On button
 *   2. Restart the computer -> full Award Modular BIOS + EPA Energy Star 2-stage boot
 *   3. Restart in MS-DOS mode -> REAL full-screen pure MS-DOS 7.1 console wired to
 *      terminalEngine.ts & Shared VFS where EXIT or WIN returns cleanly to Windows.
 * - Zero Unicode emojis — bespoke inline SVGs only.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from './realismStore';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import {
  autocompleteTerminalInput,
  createInitialSession,
  executeTerminalLine,
  getEraPrompt,
  type TerminalOutputLine,
  type TerminalSessionState,
} from '../system/terminalEngine';

export const WIN9X_SHUTDOWN_EVENT = 'wes:win9x-shutdown';

export function openWin9xShutDown(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(WIN9X_SHUTDOWN_EVENT));
}

const WIN9X_POWER_CSS = `
.w9x-dither {
  background-color: rgba(0, 0, 0, 0.35);
  background-image:
    linear-gradient(45deg, rgba(0,0,0,0.58) 25%, transparent 25%),
    linear-gradient(-45deg, rgba(0,0,0,0.58) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, rgba(0,0,0,0.58) 75%),
    linear-gradient(-45deg, transparent 75%, rgba(0,0,0,0.58) 75%);
  background-size: 4px 4px;
  background-position: 0 0, 0 2px, 2px -2px, -2px 0;
}
@keyframes w9x-cursor-blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}
.w9x-dos-cursor {
  animation: w9x-cursor-blink 1s steps(1) infinite;
}
`;

const ShutDownMonitorSvg: React.FC = () => (
  <svg width="36" height="36" viewBox="0 0 36 36" fill="none" className="shrink-0" aria-hidden="true">
    <rect x="4" y="5" width="24" height="19" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
    <rect x="6.5" y="7.5" width="19" height="14" fill="#008080" stroke="#404040" strokeWidth="1" />
    <rect x="11" y="25" width="10" height="3" fill="#808080" stroke="#000000" strokeWidth="1" />
    <rect x="8" y="28" width="16" height="3" fill="#C0C0C0" stroke="#000000" strokeWidth="1.2" />
    <path d="M27 20 L31 20 L31 29 L24 29" stroke="#000000" strokeWidth="1.8" fill="none" />
    <circle cx="23.5" cy="14.5" r="4.5" fill="#FFCC00" stroke="#804000" strokeWidth="1.2" />
    <path d="M23.5 11.8v3" stroke="#000000" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M21.4 13.1a2.6 2.6 0 1 0 4.2 0" stroke="#000000" strokeWidth="1.2" fill="none" />
  </svg>
);

type PowerPhase = 'idle' | 'dialog' | 'shuttingDown' | 'safeOff' | 'restarting' | 'msdos';

export const Win9xShutDownExperience: React.FC<{ win9xEdition: '95' | '98' }> = ({
  win9xEdition,
}) => {
  const era = useSystem((s) => s.era);
  const shutDownOpen = useSystem((s) => s.shutDownOpen);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const authenticBoot = useSystem((s) => s.authenticBoot);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';

  const [phase, setPhase] = useState<PowerPhase>('idle');
  const [choice, setChoice] = useState<'shutdown' | 'restart' | 'dos'>('shutdown');
  const [showHelp, setShowHelp] = useState(false);

  // Real MS-DOS 7.1 console state
  const [dosLines, setDosLines] = useState<TerminalOutputLine[]>([]);
  const [dosInput, setDosInput] = useState('');
  const [dosHistory, setDosHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [dosRunning, setDosRunning] = useState(false);
  const sessionRef = useRef<TerminalSessionState>(createInitialSession());
  const abortRef = useRef<AbortController | null>(null);
  const dosScrollRef = useRef<HTMLDivElement | null>(null);
  const dosInputRef = useRef<HTMLInputElement | null>(null);
  const phaseTimerRef = useRef<number | null>(null);
  const lineCounterRef = useRef(1);

  const clearTimer = useCallback(() => {
    if (phaseTimerRef.current !== null) {
      window.clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
  }, []);

  const makeLine = useCallback(
    (item: string | Omit<TerminalOutputLine, 'id'>): TerminalOutputLine => {
      const id = `dos-${lineCounterRef.current++}`;
      if (typeof item === 'string') return { id, text: item, tone: 'normal' };
      return { id, ...item };
    },
    [],
  );

  const appendLines = useCallback(
    (items: Array<string | Omit<TerminalOutputLine, 'id'>>) => {
      setDosLines((prev) => [...prev.slice(-360), ...items.map(makeLine)]);
    },
    [makeLine],
  );

  const enterMsDosMode = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    sessionRef.current = createInitialSession();
    const banner =
      win9xEdition === '98'
        ? [
            'Microsoft(R) Windows 98 [Version 4.10.2222]',
            '   (C)Copyright Microsoft Corp 1981-1999.',
            '',
            'Running in pure MS-DOS 7.1 mode (Shared VFS active).',
            'Type "dir", "cd", "type", "ver", or "help". Type EXIT or WIN to return to Windows.',
            '',
          ]
        : [
            'Microsoft(R) Windows 95 [Version 4.00.950]',
            '   (C)Copyright Microsoft Corp 1981-1995.',
            '',
            'Running in pure MS-DOS 7.0 mode (Shared VFS active).',
            'Type "dir", "cd", "type", "ver", or "help". Type EXIT or WIN to return to Windows.',
            '',
          ];
    setDosLines(banner.map((t) => makeLine(t)));
    setDosInput('');
    setDosHistory([]);
    setHistoryIdx(-1);
    setDosRunning(false);
    setPhase('msdos');
    window.setTimeout(() => dosInputRef.current?.focus(), 40);
  }, [makeLine, win9xEdition]);

  const returnFromDos = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setDosRunning(false);
    setPhase('idle');
    try {
      soundEngine.unlock();
      soundEngine.playStartupChime(win9xEdition);
    } catch {
      /* audio unavailable */
    }
  }, [win9xEdition]);

  // Sync with global shutDownOpen when era === '95'
  useEffect(() => {
    if (era !== '95') {
      clearTimer();
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      setPhase('idle');
      return;
    }
    if (shutDownOpen && phase === 'idle') {
      setShowHelp(false);
      setPhase('dialog');
    } else if (!shutDownOpen && phase === 'dialog') {
      setPhase('idle');
    }
  }, [era, shutDownOpen, phase, clearTimer]);

  // Direct event opener
  useEffect(() => {
    const onOpen = () => {
      if (useSystem.getState().era !== '95') return;
      setShowHelp(false);
      setShutDownOpen(true);
      setPhase('dialog');
    };
    window.addEventListener(WIN9X_SHUTDOWN_EVENT, onOpen);
    return () => window.removeEventListener(WIN9X_SHUTDOWN_EVENT, onOpen);
  }, [setShutDownOpen]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimer();
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
    };
  }, [clearTimer]);

  // Escape closes dialog
  useEffect(() => {
    if (phase !== 'dialog') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setShutDownOpen(false);
        setPhase('idle');
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [phase, setShutDownOpen]);

  // Auto-scroll DOS output
  useEffect(() => {
    if (phase === 'msdos' && dosScrollRef.current) {
      dosScrollRef.current.scrollTop = dosScrollRef.current.scrollHeight;
    }
  }, [dosLines, phase]);

  const handleConfirm = () => {
    clearTimer();
    setShutDownOpen(false);
    if (choice === 'shutdown') {
      useWindowManager.setState({ windows: [], activeId: null });
      useRealismStore.getState().unlockAchievement('safe-turn-off');
      try {
        soundEngine.unlock();
        soundEngine.playShutdownChime(win9xEdition);
      } catch {
        /* audio unavailable */
      }
      setPhase('shuttingDown');
      phaseTimerRef.current = window.setTimeout(() => {
        phaseTimerRef.current = null;
        setPhase('safeOff');
      }, 1150);
      return;
    }

    if (choice === 'restart') {
      try {
        soundEngine.unlock();
        soundEngine.playShutdownChime(win9xEdition);
      } catch {
        /* audio unavailable */
      }
      setPhase('restarting');
      phaseTimerRef.current = window.setTimeout(() => {
        phaseTimerRef.current = null;
        setPhase('idle');
        if (authenticBoot) {
          useSystem.setState({ booting: '95' });
        } else {
          useWindowManager.setState({ windows: [], activeId: null });
          try {
            soundEngine.playStartupChime(win9xEdition);
          } catch {
            /* audio unavailable */
          }
        }
      }, 950);
      return;
    }

    // Restart in MS-DOS mode
    try {
      soundEngine.unlock();
      soundEngine.playShutdownChime(win9xEdition);
    } catch {
      /* audio unavailable */
    }
    setPhase('restarting');
    phaseTimerRef.current = window.setTimeout(() => {
      phaseTimerRef.current = null;
      enterMsDosMode();
    }, 650);
  };

  const handlePowerOn = () => {
    setPhase('idle');
    if (authenticBoot) {
      useSystem.setState({ booting: '95' });
    } else {
      try {
        soundEngine.unlock();
        soundEngine.playStartupChime(win9xEdition);
      } catch {
        /* audio unavailable */
      }
    }
  };

  const submitDosCommand = async () => {
    const raw = dosInput;
    const trimmed = raw.trim();
    const prompt = getEraPrompt(sessionRef.current.cwdId, '95', 'dos');
    setDosInput('');
    setHistoryIdx(-1);
    appendLines([`${prompt}${raw}`]);

    if (!trimmed) return;
    setDosHistory((prev) => [trimmed, ...prev.filter((x) => x !== trimmed)].slice(0, 40));

    const low = trimmed.toLowerCase();
    if (low === 'exit' || low === 'win' || low === 'win.com') {
      appendLines([
        win9xEdition === '98' ? 'Returning to Windows 98 SE...' : 'Returning to Windows 95...',
      ]);
      clearTimer();
      phaseTimerRef.current = window.setTimeout(() => {
        phaseTimerRef.current = null;
        returnFromDos();
      }, 280);
      return;
    }

    if (low === 'cls' || low === 'clear') {
      setDosLines([]);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setDosRunning(true);
    try {
      await executeTerminalLine(trimmed, sessionRef.current, {
        era: '95',
        profile: 'dos',
        history: dosHistory,
        onPrint: appendLines,
        onClear: () => setDosLines([]),
        onColor: () => undefined,
        onTitle: () => undefined,
        onExit: returnFromDos,
        onMatrixStart: () => appendLines(['GRAPHICS MODE UNAVAILABLE IN MS-DOS 7.1 TEXT MODE.']),
        onLaunchApp: (appId, props) => {
          returnFromDos();
          useWindowManager.getState().open(appId, props);
        },
        signal: controller.signal,
      });
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setDosRunning(false);
      window.setTimeout(() => dosInputRef.current?.focus(), 10);
    }
  };

  if (era !== '95' || phase === 'idle') return null;

  if (phase === 'shuttingDown' || phase === 'restarting') {
    return (
      <div
        data-testid="win9x-power-transition"
        className="fixed inset-0 flex flex-col items-center justify-center gap-4 select-none"
        style={{
          zIndex: Z_LAYERS.boot,
          background: 'linear-gradient(180deg, #1E63B5 0%, #5CA6EA 52%, #A6D6FA 100%)',
        }}
      >
        <div
          className="text-center px-6"
          style={{
            fontFamily: win9xEdition === '98' ? '"Tahoma", Arial, sans-serif' : '"MS Sans Serif", Arial, sans-serif',
          }}
        >
          <div className="text-3xl sm:text-4xl font-bold text-black/80 tracking-tight mb-2">
            Microsoft Windows <span className="font-normal">{win9xEdition}</span>
          </div>
          <div className="text-base sm:text-lg font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
            {phase === 'restarting'
              ? choice === 'dos'
                ? isFa
                  ? 'در حال ورود به محیط MS-DOS...'
                  : 'Restarting in MS-DOS mode...'
                : isFa
                  ? 'لطفاً صبر کنید، ویندوز در حال راه‌اندازی مجدد است...'
                  : 'Please wait while your computer restarts...'
              : isFa
                ? 'لطفاً صبر کنید، ویندوز در حال خاموش شدن است...'
                : 'Please wait while your computer shuts down...'}
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'safeOff') {
    return (
      <div
        data-testid="win9x-safe-off-screen"
        className="fixed inset-0 bg-black flex flex-col items-center justify-center gap-7 select-none px-6"
        style={{ zIndex: Z_LAYERS.boot }}
      >
        <div className="text-center space-y-3">
          <div
            className="text-2xl sm:text-3xl font-bold tracking-wide"
            style={{
              color: '#FF8C00',
              fontFamily: '"Courier New", Consolas, monospace',
              textShadow: '0 0 18px rgba(255, 140, 0, 0.35)',
            }}
          >
            It is now safe to turn off your computer.
          </div>
          {isFa && (
            <div dir="rtl" className="text-xs text-amber-500/85">
              اکنون می‌توانید رایانه خود را با خیال راحت خاموش کنید.
            </div>
          )}
        </div>
        <button
          type="button"
          data-testid="win9x-power-on-btn"
          onClick={handlePowerOn}
          className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold border border-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.35)] flex items-center gap-2 cursor-pointer transition-colors"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
            <path d="M8 2v5" strokeLinecap="round" />
            <path d="M4.6 4.4a5 5 0 1 0 6.8 0" strokeLinecap="round" />
          </svg>
          <span>{isFa ? 'روشن کردن سیستم (Power On)' : 'Power On'}</span>
        </button>
      </div>
    );
  }

  if (phase === 'msdos') {
    const prompt = getEraPrompt(sessionRef.current.cwdId, '95', 'dos');
    return (
      <div
        data-testid="win9x-msdos-mode"
        onClick={() => dosInputRef.current?.focus()}
        className="fixed inset-0 bg-black text-[#C0C0C0] font-mono text-sm flex flex-col p-3 sm:p-5 select-text"
        style={{ zIndex: Z_LAYERS.boot }}
      >
        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/15 shrink-0">
          <span className="text-xs text-neutral-400">
            {win9xEdition === '98' ? 'MS-DOS 7.1 Mode — Shared VFS' : 'MS-DOS 7.0 Mode — Shared VFS'}
          </span>
          <button
            type="button"
            data-testid="win9x-dos-return-btn"
            onClick={returnFromDos}
            className="px-2.5 py-1 bg-[#C0C0C0] hover:bg-white text-black text-xs font-bold border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
          >
            {isFa ? 'بازگشت به ویندوز (EXIT)' : 'Return to Windows (EXIT)'}
          </button>
        </div>

        <div ref={dosScrollRef} className="flex-1 min-h-0 overflow-y-auto space-y-0.5 leading-snug whitespace-pre-wrap break-words">
          {dosLines.map((ln) => (
            <div
              key={ln.id}
              className={
                ln.tone === 'error'
                  ? 'text-[#FF6B6B]'
                  : ln.tone === 'success'
                    ? 'text-[#6BFF8E]'
                    : ln.tone === 'info'
                      ? 'text-[#7DD3FC]'
                      : ln.tone === 'warn'
                        ? 'text-[#FDE047]'
                        : 'text-[#C0C0C0]'
              }
            >
              {ln.text || ' '}
            </div>
          ))}

          {!dosRunning && (
            <div className="flex items-center">
              <span className="text-white shrink-0">{prompt}</span>
              <input
                ref={dosInputRef}
                data-testid="win9x-dos-input"
                autoFocus
                value={dosInput}
                onChange={(e) => setDosInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void submitDosCommand();
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (dosHistory.length > 0) {
                      const next = Math.min(dosHistory.length - 1, historyIdx + 1);
                      setHistoryIdx(next);
                      setDosInput(dosHistory[next] ?? '');
                    }
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const next = historyIdx - 1;
                    if (next < 0) {
                      setHistoryIdx(-1);
                      setDosInput('');
                    } else {
                      setHistoryIdx(next);
                      setDosInput(dosHistory[next] ?? '');
                    }
                  } else if (e.key === 'Tab') {
                    e.preventDefault();
                    const matches = autocompleteTerminalInput(
                      dosInput,
                      sessionRef.current.cwdId,
                      '95',
                    );
                    if (matches.length === 1) setDosInput(matches[0]);
                    else if (matches.length > 1) appendLines([matches.join('   ')]);
                  } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
                    e.preventDefault();
                    abortRef.current?.abort();
                  }
                }}
                spellCheck={false}
                autoComplete="off"
                className="flex-1 bg-transparent text-white outline-none border-none font-mono text-sm"
              />
              <span className="w-2 h-4 bg-[#C0C0C0] w9x-dos-cursor inline-block shrink-0" />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="win9x-shutdown-modal"
      className="fixed inset-0 w9x-dither flex items-center justify-center p-3"
      style={{ zIndex: Z_LAYERS.shutDown }}
      onPointerDown={() => {
        setShutDownOpen(false);
        setPhase('idle');
      }}
    >
      <style>{WIN9X_POWER_CSS}</style>
      <div
        onPointerDown={(e) => e.stopPropagation()}
        dir={isFa ? 'rtl' : 'ltr'}
        className="w-[385px] max-w-[94vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] p-0.5 text-xs"
        style={{ fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : '"MS Sans Serif", Tahoma, sans-serif' }}
      >
        <div
          className="flex items-center justify-between px-2 py-1 text-white font-bold"
          style={{
            background:
              win9xEdition === '98'
                ? 'linear-gradient(90deg, #000080 0%, #1084D0 100%)'
                : '#000080',
          }}
        >
          <span>{isFa ? 'خاموش کردن ویندوز' : 'Shut Down Windows'}</span>
          <button
            type="button"
            onClick={() => {
              setShutDownOpen(false);
              setPhase('idle');
            }}
            aria-label="Close"
            className="w-4 h-4 bg-[#C0C0C0] text-black border-t border-l border-white border-r border-b border-r-[#404040] border-b-[#404040] text-[10px] leading-none flex items-center justify-center cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-start gap-3">
            <ShutDownMonitorSvg />
            <div className="space-y-2 flex-1">
              <div className="font-semibold">
                {isFa ? 'می‌خواهید رایانه چه کاری انجام دهد؟' : 'What do you want the computer to do?'}
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="w9x-shutdown-choice"
                  data-testid="w9x-choice-shutdown"
                  checked={choice === 'shutdown'}
                  onChange={() => setChoice('shutdown')}
                />
                <span>
                  {isFa ? 'خاموش کردن رایانه (Shut down)' : 'Shut down the computer'}
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="w9x-shutdown-choice"
                  data-testid="w9x-choice-restart"
                  checked={choice === 'restart'}
                  onChange={() => setChoice('restart')}
                />
                <span>
                  {isFa ? 'راه‌اندازی مجدد (Restart)' : 'Restart the computer'}
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="w9x-shutdown-choice"
                  data-testid="w9x-choice-dos"
                  checked={choice === 'dos'}
                  onChange={() => setChoice('dos')}
                />
                <span>
                  {isFa ? 'راه‌اندازی در محیط MS-DOS' : 'Restart in MS-DOS mode'}
                </span>
              </label>
            </div>
          </div>

          {showHelp && (
            <div className="p-2 bg-[#FFFFE1] border border-black text-[11px] leading-snug">
              {isFa
                ? 'خاموش کردن صفحه کلاسیک نارنجی "It is now safe to turn off your computer" را نمایش می‌دهد. گزینه Restart دوباره BIOS را اجرا می‌کند و MS-DOS mode کنسول واقعی متصل به VFS را باز می‌کند.'
                : 'Shut down closes Windows and shows the classic orange power-off screen. Restart runs the full Award BIOS + EPA Energy Star boot. MS-DOS mode launches a pure command console wired to Shared VFS (type EXIT to return).'}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#808080]">
            <button
              type="button"
              data-testid="win9x-shutdown-ok"
              onClick={handleConfirm}
              className="min-w-[74px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-black border-b-black font-bold cursor-pointer"
            >
              {isFa ? 'تأیید' : 'OK'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShutDownOpen(false);
                setPhase('idle');
              }}
              className="min-w-[74px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
            >
              {isFa ? 'انصراف' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              className="min-w-[68px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
            >
              {isFa ? 'راهنما' : 'Help'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
