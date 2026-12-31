/**
 * Phase 5B-4: Win 10 Action Center & Win 11 Fluent 2 Notification Center Drawer
 * - Persistent history (`localStorage` `win_sim_notif_history_v1`, max 30 entries)
 * - Grouped by source app, timestamps, per-item dismiss, "Clear all", live DND toggle,
 *   and live unread count for the Taskbar bell badge.
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { openSnippingTool } from '../apps/SnippingToolApp';
import { useRealismStore } from '../components/realismStore';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useEraSetting, useRegistry } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { useSystemSettings } from './systemSettingsStore';

export interface NotificationHistoryEntry {
  id: string;
  title: string;
  body: string;
  appName: string;
  iconKind: 'facebook' | 'youtube' | 'twitter' | 'wikipedia' | 'system';
  ts: number;
  read: boolean;
}

const NOTIF_HISTORY_KEY = 'win_sim_notif_history_v1';
const NOTIF_HISTORY_EVENT = 'win-sim-notif-history-change';
const NOTIF_DRAWER_EVENT = 'win-sim-notif-drawer-toggle';
const MAX_HISTORY = 30;

let historyCache: NotificationHistoryEntry[] | null = null;
let drawerOpenState = false;

function loadHistory(): NotificationHistoryEntry[] {
  if (historyCache) return historyCache;
  try {
    const raw = localStorage.getItem(NOTIF_HISTORY_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        historyCache = arr.slice(0, MAX_HISTORY) as NotificationHistoryEntry[];
        return historyCache;
      }
    }
  } catch {
    /* ignore */
  }
  historyCache = [];
  return historyCache;
}

function saveHistory(next: NotificationHistoryEntry[]): void {
  historyCache = next.slice(0, MAX_HISTORY);
  try {
    localStorage.setItem(NOTIF_HISTORY_KEY, JSON.stringify(historyCache));
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTIF_HISTORY_EVENT, { detail: historyCache }));
  }
}

export function recordNotificationHistory(entry: {
  title: string;
  body: string;
  appName?: string;
  iconKind?: NotificationHistoryEntry['iconKind'];
}): void {
  const prev = loadHistory();
  const item: NotificationHistoryEntry = {
    id: `nh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: entry.title,
    body: entry.body,
    appName: entry.appName?.trim() || 'Windows Museum',
    iconKind: entry.iconKind ?? 'system',
    ts: Date.now(),
    read: drawerOpenState,
  };
  saveHistory([item, ...prev]);
}

export function dismissNotificationItem(id: string): void {
  saveHistory(loadHistory().filter((n) => n.id !== id));
}

export function clearNotificationHistory(): void {
  saveHistory([]);
}

export function markAllNotificationsRead(): void {
  const cur = loadHistory();
  if (!cur.some((n) => !n.read)) return;
  saveHistory(cur.map((n) => ({ ...n, read: true })));
}

export function toggleNotificationDrawer(force?: boolean): void {
  drawerOpenState = typeof force === 'boolean' ? force : !drawerOpenState;
  if (drawerOpenState) markAllNotificationsRead();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTIF_DRAWER_EVENT, { detail: drawerOpenState }));
  }
}

export function useNotificationHistory(): {
  items: NotificationHistoryEntry[];
  unreadCount: number;
  drawerOpen: boolean;
} {
  const [items, setItems] = useState<NotificationHistoryEntry[]>(() => loadHistory());
  const [drawerOpen, setDrawerOpen] = useState<boolean>(drawerOpenState);

  useEffect(() => {
    const onHist = (e: Event) => {
      const next = (e as CustomEvent<NotificationHistoryEntry[]>).detail;
      if (Array.isArray(next)) setItems(next);
    };
    const onDrawer = (e: Event) => {
      const next = (e as CustomEvent<boolean>).detail;
      if (typeof next === 'boolean') setDrawerOpen(next);
    };
    window.addEventListener(NOTIF_HISTORY_EVENT, onHist);
    window.addEventListener(NOTIF_DRAWER_EVENT, onDrawer);
    return () => {
      window.removeEventListener(NOTIF_HISTORY_EVENT, onHist);
      window.removeEventListener(NOTIF_DRAWER_EVENT, onDrawer);
    };
  }, []);

  const unreadCount = useMemo(() => items.filter((n) => !n.read).length, [items]);
  return { items, unreadCount, drawerOpen };
}

function formatRelTime(ts: number, isFa: boolean): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return isFa ? 'همین الان' : 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return isFa ? `${mins} دقیقه پیش` : `${mins}m ago`;
  try {
    return new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

const SourceGlyph: React.FC<{ kind: NotificationHistoryEntry['iconKind'] }> = ({ kind }) => {
  const fill =
    kind === 'facebook'
      ? '#2563EB'
      : kind === 'youtube'
        ? '#DC2626'
        : kind === 'twitter'
          ? '#0EA5E9'
          : kind === 'wikipedia'
            ? '#475569'
            : '#0284C7';
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className="shrink-0" aria-hidden="true">
      <rect width="16" height="16" rx="4" fill={fill} />
      {kind === 'youtube' ? (
        <polygon points="6.2,4.5 11.8,8 6.2,11.5" fill="#FFFFFF" />
      ) : (
        <circle cx="8" cy="8" r="3" fill="#FFFFFF" opacity="0.9" />
      )}
    </svg>
  );
};

export const NotificationCenterDrawer: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const { items, drawerOpen } = useNotificationHistory();
  const { settings, update } = useSystemSettings();
  const [win10Variant] = useEraSetting('10', 'ThemeVariant', 'Dark');
  const [win11Variant] = useEraSetting('11', 'ThemeVariant', 'Light');
  const [quickExpanded, setQuickExpanded] = useState(true);
  const [btEnabled, setBtEnabled] = useState(true);

  useEffect(() => {
    if (!drawerOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('[data-tray-flyout="true"]') || e.target.closest('[data-tray-root="true"]')) {
        return;
      }
      toggleNotificationDrawer(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toggleNotificationDrawer(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [drawerOpen]);

  if (!drawerOpen || (era !== '10' && era !== '11')) return null;

  const isWin11 = era === '11';
  const isDark = isWin11 ? win11Variant === 'Dark' : win10Variant !== 'Light';
  const tbHeight = ERA_CONFIG[era].taskbar.height;

  const grouped = items.reduce<Record<string, NotificationHistoryEntry[]>>((acc, item) => {
    const key = item.appName || 'System';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
  const groupKeys = Object.keys(grouped);

  const shellClass = isWin11
    ? isDark
      ? 'bg-[#1F242D]/94 text-slate-100 border border-white/15 rounded-2xl shadow-[0_20px_48px_rgba(0,0,0,0.55)] backdrop-blur-2xl'
      : 'bg-[#F3F6FA]/94 text-slate-900 border border-black/12 rounded-2xl shadow-[0_20px_48px_rgba(0,0,0,0.28)] backdrop-blur-2xl'
    : isDark
      ? 'bg-[#1A1A1A]/96 text-white border-s border-white/15 shadow-2xl backdrop-blur-xl rounded-none'
      : 'bg-[#F2F2F2]/96 text-slate-900 border-s border-black/15 shadow-2xl backdrop-blur-xl rounded-none';

  const node = (
    <div
      data-tray-flyout="true"
      data-testid="notification-center-drawer"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed flex flex-col w-[336px] max-w-[calc(100vw-20px)] text-xs select-none overflow-hidden ${shellClass}`}
      style={{
        right: isWin11 ? 12 : 0,
        top: isWin11 ? 'auto' : 0,
        bottom: isWin11 ? tbHeight + 12 : tbHeight,
        maxHeight: isWin11 ? 'min(540px, calc(var(--wm-vh, 100vh) - 90px))' : 'calc(var(--wm-vh, 100vh) - 48px)',
        zIndex: Z_LAYERS.flyout + 24,
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif'
          : '"Segoe UI", Inter, sans-serif',
      }}
    >
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-current/10 shrink-0">
        <span className="font-semibold text-[13px]">
          {isWin11
            ? isFa
              ? 'اعلان‌ها'
              : 'Notifications'
            : isFa
              ? 'مرکز اعلان‌ها (Action Center)'
              : 'Action Center'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="notif-dnd-toggle"
            onClick={() => update({ doNotDisturb: !settings.doNotDisturb })}
            title={isFa ? 'حالت مزاحم نشوید' : 'Do Not Disturb'}
            className={`px-2 py-1 text-[10.5px] font-medium flex items-center gap-1 cursor-pointer border transition-colors ${
              isWin11 ? 'rounded-md' : 'rounded-none'
            } ${
              settings.doNotDisturb
                ? 'bg-[#0078D4] text-white border-[#0078D4]'
                : 'border-current/20 hover:bg-current/10'
            }`}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-9.3-5M6.3 6.3A6 6 0 0 0 6 8v5l-2 2h11M13.7 21a2 2 0 0 1-3.4 0M3 3l18 18" strokeLinecap="round" />
            </svg>
            <span>{isFa ? 'مزاحم نشوید' : 'DND'}</span>
          </button>
          <button
            type="button"
            onClick={() => clearNotificationHistory()}
            disabled={items.length === 0}
            className={`px-2 py-1 text-[10.5px] font-medium cursor-pointer border border-current/20 hover:bg-current/10 disabled:opacity-40 ${
              isWin11 ? 'rounded-md' : 'rounded-none'
            }`}
          >
            {isFa ? 'پاک کردن' : 'Clear all'}
          </button>
          <button
            type="button"
            onClick={() => toggleNotificationDrawer(false)}
            aria-label="Close"
            className={`w-6 h-6 flex items-center justify-center hover:bg-current/12 cursor-pointer ${
              isWin11 ? 'rounded-md' : ''
            }`}
          >
            <svg width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M2 2l8 8M10 2L2 10" />
            </svg>
          </button>
        </div>
      </div>

      {/* Grouped History List */}
      <div className="flex-1 min-h-[160px] overflow-y-auto p-3 space-y-3">
        {items.length === 0 ? (
          <div className="h-36 flex flex-col items-center justify-center gap-2 opacity-60 text-center">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span>{isFa ? 'هیچ اعلان جدیدی وجود ندارد' : 'No new notifications'}</span>
          </div>
        ) : (
          groupKeys.map((appKey) => (
            <div key={appKey} className="space-y-1.5">
              <div className="px-1 flex items-center justify-between text-[10.5px] font-semibold opacity-70">
                <span>{appKey}</span>
                <span>{grouped[appKey].length}</span>
              </div>
              {grouped[appKey].map((n) => (
                <div
                  key={n.id}
                  className={`p-2.5 border transition-colors ${
                    isWin11
                      ? isDark
                        ? 'rounded-xl bg-white/[0.06] border-white/10'
                        : 'rounded-xl bg-white/90 border-black/10 shadow-sm'
                      : isDark
                        ? 'rounded-none bg-white/[0.07] border-white/12'
                        : 'rounded-none bg-white border-black/12'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <SourceGlyph kind={n.iconKind} />
                      <span className="font-semibold text-[11.5px] truncate">{n.title}</span>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss"
                      onClick={() => dismissNotificationItem(n.id)}
                      className="w-5 h-5 flex items-center justify-center rounded hover:bg-current/15 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                    >
                      <svg width="9" height="9" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <path d="M2 2l8 8M10 2L2 10" />
                      </svg>
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] opacity-85 leading-snug">{n.body}</p>
                  <div className="mt-1 text-[9.5px] opacity-55">{formatRelTime(n.ts, isFa)}</div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Win 10 Collapsible Bottom 8-Tile Quick Actions Grid */}
      {!isWin11 && (
        <div className="p-2.5 border-t border-current/12 shrink-0 space-y-2" data-testid="win10-quick-actions">
          <div className="flex items-center justify-between px-0.5 text-[10.5px]">
            <button
              type="button"
              onClick={() => setQuickExpanded((v) => !v)}
              className="text-[#38BDF8] hover:underline font-medium cursor-pointer"
            >
              {quickExpanded
                ? isFa ? 'جمع کردن' : 'Collapse'
                : isFa ? 'گسترش همه (۸)' : 'Expand'}
            </button>
            <span className="opacity-60">{isFa ? 'اقدامات سریع' : 'Quick actions'}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              {
                id: 'location',
                label: isFa ? 'موقعیت' : 'Location',
                active: settings.privacyLocation,
                onClick: () => update({ privacyLocation: !settings.privacyLocation }),
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z" /><circle cx="12" cy="11" r="2" /></svg>,
              },
              {
                id: 'saver',
                label: isFa ? 'باتری' : 'Battery saver',
                active: settings.energySaver,
                onClick: () => update({ energySaver: !settings.energySaver }),
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="2" y="7" width="16" height="10" rx="2" /><path d="M22 11v2" /></svg>,
              },
              {
                id: 'bluetooth',
                label: isFa ? 'بلوتوث' : 'Bluetooth',
                active: btEnabled && !settings.airplaneMode,
                onClick: () => setBtEnabled((v) => !v),
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 7l10 10-5 4V3l5 4L7 17" /></svg>,
              },
              {
                id: 'nightlight',
                label: isFa ? 'نور شب' : 'Night light',
                active: settings.nightLightEnabled,
                onClick: () => update({ nightLightEnabled: !settings.nightLightEnabled }),
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
                    <path d="M16 4v2.5M14.8 5.2h2.4M19.5 8v1.6M18.7 8.8h1.6" strokeWidth="1.6" />
                  </svg>
                ),
              },
              {
                id: 'airplane',
                label: isFa ? 'پرواز' : 'Airplane',
                active: settings.airplaneMode,
                onClick: () => update({ airplaneMode: !settings.airplaneMode }),
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" /></svg>,
              },
              {
                id: 'snip',
                label: isFa ? 'برش صفحه' : 'Screen snip',
                active: false,
                onClick: () => {
                  toggleNotificationDrawer(false);
                  openSnippingTool();
                },
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8 16L18 4M16 16L6 4" /></svg>,
              },
              {
                id: 'network',
                label: isFa ? 'شبکه' : 'Network',
                active: settings.wifiEnabled && !settings.airplaneMode,
                onClick: () => update({ wifiEnabled: !settings.wifiEnabled, airplaneMode: false }),
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M5 12.55a11 11 0 0 1 14.08 0M8.53 16.11a6 6 0 0 1 6.95 0" /><circle cx="12" cy="20" r="1.2" fill="currentColor" stroke="none" /></svg>,
              },
              {
                id: 'settings',
                label: isFa ? 'تنظیمات' : 'All settings',
                active: false,
                onClick: () => {
                  toggleNotificationDrawer(false);
                  useWindowManager.getState().open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
                },
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="3.2" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
                  </svg>
                ),
              },
            ]
              .slice(0, quickExpanded ? 8 : 4)
              .map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  data-testid={`win10-qa-${tile.id}`}
                  onClick={tile.onClick}
                  className={`h-14 p-1.5 text-[9.5px] leading-tight font-medium border text-start flex flex-col justify-between cursor-pointer transition-colors ${
                    tile.active
                      ? 'bg-[#0078D4] text-white border-[#0078D4]'
                      : 'bg-current/5 border-current/15 hover:bg-current/12'
                  }`}
                >
                  {tile.icon}
                  <span className="truncate w-full">{tile.label}</span>
                </button>
              ))}
          </div>
          {/* Live Screen Brightness Slider */}
          <div className="pt-1.5 px-0.5 flex items-center gap-2.5" data-testid="win10-qa-brightness">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="shrink-0 opacity-85" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
            </svg>
            <input
              type="range"
              min={35}
              max={100}
              value={settings.brightness}
              aria-label={isFa ? 'روشنایی صفحه' : 'Screen brightness'}
              onChange={(e) => {
                const val = Number(e.target.value);
                update({ brightness: val });
                useRegistry.getState().setRegValue(
                  'HKEY_CURRENT_USER\\Software\\WindowsSim',
                  'ScreenBrightness',
                  { type: 'REG_DWORD', data: val },
                );
              }}
              className="flex-1 h-1 accent-[#0078D4] cursor-pointer"
            />
            <span className="text-[10.5px] font-mono opacity-80 w-9 text-end shrink-0">
              {settings.brightness}%
            </span>
          </div>
        </div>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(node, document.body) : node;
};
