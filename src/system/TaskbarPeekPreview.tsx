import React, { useEffect, useRef } from 'react';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import type { EraId, WindowState } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';
import { triggerMediaSessionAction, useMediaSession } from './mediaDspEngine';

export interface TaskbarPeekPreviewProps {
  era: EraId;
  windows: WindowState[];
  onFocus: (winId: string) => void;
  onClose: (winId: string) => void;
  onHoverWin?: (winId: string | null) => void;
  onMouseEnterPopup?: () => void;
  onMouseLeavePopup?: () => void;
}

/**
 * Shared floating hover preview card for Vista, Windows 7, Windows 10, and Windows 11 taskbars.
 * Displays era-authentic miniature window frames, click-to-focus/restore, and quick red close (×).
 */
export const TaskbarPeekPreview: React.FC<TaskbarPeekPreviewProps> = ({
  era,
  windows,
  onFocus,
  onClose,
  onHoverWin,
  onMouseEnterPopup,
  onMouseLeavePopup,
}) => {
  const media = useMediaSession();
  if (windows.length === 0) return null;

  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';

  const shellStyle: React.CSSProperties =
    era === 'vista'
      ? {
          background: 'rgba(175, 212, 238, 0.88)',
          borderColor: 'rgba(255, 255, 255, 0.65)',
          backdropFilter: 'blur(16px)',
          borderRadius: 10,
        }
      : era === '7'
        ? {
            background: 'rgba(198, 224, 248, 0.88)',
            borderColor: 'rgba(255, 255, 255, 0.72)',
            backdropFilter: 'blur(18px)',
            borderRadius: 10,
          }
        : isWin11
          ? {
              background: 'rgba(24, 34, 52, 0.92)',
              borderColor: 'rgba(255, 255, 255, 0.16)',
              backdropFilter: 'blur(24px)',
              borderRadius: 12,
            }
          : {
              background: 'rgba(20, 24, 34, 0.94)',
              borderColor: 'rgba(255, 255, 255, 0.18)',
              backdropFilter: 'blur(14px)',
              borderRadius: 6,
            };

  const titlebarBg =
    era === 'vista'
      ? 'linear-gradient(90deg, #0D9488, #1E3A8A)'
      : era === '7'
        ? 'linear-gradient(90deg, #0284C7, #38BDF8)'
        : isWin11
          ? 'rgba(51, 65, 85, 0.92)'
          : '#1E293B';

  return (
    <div
      data-testid={`taskbar-peek-${era}`}
      onMouseEnter={onMouseEnterPopup}
      onMouseLeave={onMouseLeavePopup}
      className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 border shadow-2xl flex gap-2 select-none max-w-[92vw] overflow-x-auto"
      style={{ ...shellStyle, zIndex: Z_LAYERS.flyout + 2 }}
    >
      {windows.map((w) => {
        const meta = APP_META[w.appId];
        return (
          <div
            key={w.id}
            onMouseEnter={() => onHoverWin?.(w.id)}
            onMouseLeave={() => onHoverWin?.(null)}
            onClick={() => onFocus(w.id)}
            className={`w-40 shrink-0 rounded-md p-1.5 border cursor-pointer flex flex-col gap-1.5 transition-colors ${
              isAero
                ? 'bg-white/65 hover:bg-white/90 border-white/75 text-slate-900'
                : 'bg-white/[0.06] hover:bg-white/[0.14] border-white/12 text-slate-100'
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-[10.5px] font-semibold">
              <div className="flex items-center gap-1 min-w-0">
                <EraIcon kind={meta.icon} size={13} className="shrink-0" />
                <span className="truncate">{w.title}</span>
              </div>
              <button
                type="button"
                aria-label={`Close ${w.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onClose(w.id);
                }}
                className="w-4 h-4 rounded-sm bg-rose-600/90 hover:bg-rose-500 text-white text-[10px] leading-none flex items-center justify-center cursor-pointer shrink-0"
              >
                ×
              </button>
            </div>

            <div className="h-[78px] rounded overflow-hidden border border-black/25 bg-white flex flex-col">
              <div
                className="h-3 px-1.5 flex items-center justify-between text-[7px] text-white/90 shrink-0"
                style={{ background: titlebarBg }}
              >
                <span className="truncate">{w.title}</span>
                <span className="opacity-75">□ ×</span>
              </div>
              <div
                className={`flex-1 flex flex-col items-center justify-center gap-1 ${
                  isAero ? 'bg-slate-50 text-slate-600' : 'bg-slate-900/95 text-slate-300'
                }`}
              >
                <EraIcon kind={meta.icon} size={26} />
                <span className="text-[9px] font-mono opacity-75 truncate max-w-[136px] px-1">
                  {isAero && (w.appId === 'mediaplayer' || w.appId === 'winamp')
                    ? media.title || 'Ready to play'
                    : w.minimized
                      ? 'Minimized'
                      : `${w.w}×${w.h}`}
                </span>
              </div>
              {isAero && (w.appId === 'mediaplayer' || w.appId === 'winamp') && (
                <div
                  data-testid="taskbar-peek-media-controls"
                  className="h-6 bg-slate-900/88 text-white flex items-center justify-center gap-2 border-t border-white/20 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label="Previous track"
                    onClick={() => triggerMediaSessionAction('prev')}
                    className="w-5 h-5 rounded hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                      <rect x="1.5" y="2" width="1.8" height="8" />
                      <polygon points="10.5,2 4,6 10.5,10" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    aria-label={media.isPlaying ? 'Pause' : 'Play'}
                    onClick={() => triggerMediaSessionAction('toggle')}
                    className="w-5 h-5 rounded bg-sky-500/80 hover:bg-sky-400 flex items-center justify-center cursor-pointer"
                  >
                    {media.isPlaying ? (
                      <svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                        <rect x="2.2" y="2" width="2.6" height="8" />
                        <rect x="7.2" y="2" width="2.6" height="8" />
                      </svg>
                    ) : (
                      <svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                        <polygon points="3,1.8 10,6 3,10.2" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Next track"
                    onClick={() => triggerMediaSessionAction('next')}
                    className="w-5 h-5 rounded hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                      <polygon points="1.5,2 8,6 1.5,10" />
                      <rect x="8.7" y="2" width="1.8" height="8" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Small grace-delay hook (`160ms` close delay) for flicker-free taskbar hover previews. */
export function usePeekHoverGrace(delayMs = 160) {
  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const cancel = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const schedule = (fn: () => void) => {
    cancel();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      fn();
    }, delayMs);
  };

  return { cancel, schedule };
}
