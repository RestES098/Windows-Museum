import React, { useEffect, useState } from 'react';
import { playOsNotifyChime } from '../browser/retroBrowserAudio';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { recordNotificationHistory } from './NotificationCenterDrawer';
import { getSystemSettings } from './systemSettingsStore';

export interface OsNotificationPayload {
  title: string;
  body: string;
  appName?: string;
  iconKind?: 'facebook' | 'youtube' | 'twitter' | 'wikipedia' | 'system';
  action?: {
    labelEn?: string;
    labelFa?: string;
    onClick: () => void;
  };
}

interface OsNotificationItem extends OsNotificationPayload {
  id: string;
}

export const OS_NOTIFY_EVENT = 'wes:os-notify';

/** Fires an era-authentic OS notification toast cleanly from anywhere in the simulator. */
export function emitOsNotification(payload: OsNotificationPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<OsNotificationPayload>(OS_NOTIFY_EVENT, { detail: payload }));
}

const NotifyGlyph: React.FC<{ kind?: OsNotificationPayload['iconKind'] }> = ({ kind }) => {
  const color =
    kind === 'facebook'
      ? '#3B5998'
      : kind === 'youtube'
        ? '#CC0000'
        : kind === 'twitter'
          ? '#00ACED'
          : kind === 'wikipedia'
            ? '#334155'
            : '#0EA5E9';
  return (
    <span
      className="w-5 h-5 rounded-sm flex items-center justify-center text-white text-[10px] font-black shrink-0"
      style={{ background: color }}
      aria-hidden="true"
    >
      {kind === 'facebook' ? (
        'f'
      ) : kind === 'youtube' ? (
        <svg width="9" height="9" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
          <polygon points="2,1 9,5 2,9" />
        </svg>
      ) : kind === 'twitter' ? (
        't'
      ) : kind === 'wikipedia' ? (
        'W'
      ) : (
        'i'
      )}
    </span>
  );
};

export const EraNotificationToast: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const [muted] = useSimSetting<number>('Muted', 0);
  const [items, setItems] = useState<OsNotificationItem[]>([]);

  useEffect(() => {
    const onNotify = (e: Event) => {
      const detail = (e as CustomEvent<OsNotificationPayload>).detail;
      if (!detail?.title) return;
      recordNotificationHistory(detail);
      if (getSystemSettings().doNotDisturb) return;
      const id = `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      playOsNotifyChime(useSystem.getState().era, muted === 1);
      setItems((prev) => [...prev.slice(-2), { ...detail, id }]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.id !== id));
      }, 4800);
    };
    window.addEventListener(OS_NOTIFY_EVENT, onNotify);
    return () => window.removeEventListener(OS_NOTIFY_EVENT, onNotify);
  }, [muted]);

  if (items.length === 0) return null;

  const isFa = lang === 'fa';
  const isBalloonEra = era === 'xp' || era === 'vista' || era === '7';
  const isClassicBox = era === '1.0' || era === '3.1' || era === '95';
  const isMetro = era === '8';

  return (
    <div
      aria-live="polite"
      dir={isFa ? 'rtl' : 'ltr'}
      className={`pointer-events-none fixed z-[10800] flex flex-col gap-2.5 w-[290px] max-w-[calc(100vw-24px)] ${
        isFa ? 'left-3' : 'right-3'
      } bottom-12`}
      style={{
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif'
          : isBalloonEra || isClassicBox
            ? 'Tahoma, Arial, sans-serif'
            : '"Segoe UI", Inter, sans-serif',
      }}
    >
      {items.map((item) => {
        if (isBalloonEra) {
          const clickable = Boolean(item.action);
          return (
            <div
              key={item.id}
              onClick={
                clickable
                  ? () => {
                      item.action?.onClick();
                      setItems((prev) => prev.filter((x) => x.id !== item.id));
                    }
                  : undefined
              }
              className={`pointer-events-auto relative rounded-lg bg-[#FFFFE1] text-black border border-[#555555] shadow-[2px_3px_10px_rgba(0,0,0,0.35)] px-3 py-2 text-[11px] ${
                clickable ? 'cursor-pointer hover:bg-[#FFFFEE]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <NotifyGlyph kind={item.iconKind} />
                  <span className="font-bold truncate">{item.title}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setItems((prev) => prev.filter((x) => x.id !== item.id));
                  }}
                  aria-label="Dismiss notification"
                  className="w-4 h-4 rounded-sm border border-transparent hover:border-[#808080] hover:bg-black/10 text-[11px] leading-none font-bold cursor-pointer shrink-0"
                >
                  ×
                </button>
              </div>
              <p className="mt-1 text-[10.5px] leading-snug text-[#222]">{item.body}</p>
              {item.action?.labelEn && (
                <div className="mt-1 text-[10px] font-bold text-[#003399] underline">
                  {isFa ? item.action.labelFa ?? item.action.labelEn : item.action.labelEn}
                </div>
              )}
              {/* Authentic speech balloon tail toward system tray */}
              <span
                aria-hidden="true"
                className={`absolute -bottom-[7px] ${isFa ? 'left-6' : 'right-6'} w-3 h-3 bg-[#FFFFE1] border-r border-b border-[#555555] rotate-45`}
              />
            </div>
          );
        }

        if (isClassicBox) {
          return (
            <div
              key={item.id}
              className="pointer-events-auto bg-[#DFDFDF] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-lg p-2.5 text-[11px]"
            >
              <div className="flex items-center justify-between gap-2 font-bold">
                <span className="truncate">{item.title}</span>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  className="px-1 bg-[#C0C0C0] border border-black text-[10px] cursor-pointer"
                >
                  ×
                </button>
              </div>
              <p className="mt-1 text-[10.5px] leading-snug">{item.body}</p>
            </div>
          );
        }

        if (isMetro) {
          return (
            <div
              key={item.id}
              className="pointer-events-auto bg-[#1E1E1E] text-white border-l-4 border-[#00ADEF] shadow-xl p-3 text-[11.5px]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <NotifyGlyph kind={item.iconKind} />
                  <span className="font-bold truncate">{item.title}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  className="text-slate-300 hover:text-white cursor-pointer text-xs font-bold"
                >
                  ×
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-200 leading-snug">{item.body}</p>
            </div>
          );
        }

        // Windows 10 & 11 Fluent Action Center Toast
        return (
          <div
            key={item.id}
            className="pointer-events-auto rounded-xl bg-[#0F172A]/92 text-slate-100 border border-white/15 shadow-[0_12px_36px_rgba(0,0,0,0.45)] backdrop-blur-xl px-3 py-2.5 text-[11.5px]"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-300 font-semibold">
                <NotifyGlyph kind={item.iconKind} />
                <span>{item.appName ?? 'Windows Museum'}</span>
              </div>
              <button
                type="button"
                onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                className="w-5 h-5 rounded-full hover:bg-white/15 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer text-xs"
              >
                ×
              </button>
            </div>
            <div className="font-bold text-white leading-tight">{item.title}</div>
            <p className="mt-0.5 text-[10.5px] text-slate-300 leading-snug">{item.body}</p>
          </div>
        );
      })}
    </div>
  );
};
