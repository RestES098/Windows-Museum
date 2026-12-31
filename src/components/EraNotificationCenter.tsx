import React from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const EraNotificationCenter: React.FC = () => {
  const era = useSystem((s) => s.era);
  const notifications = useRealismStore((s) => s.notifications);
  const activeBanner = useRealismStore((s) => s.activeBanner);
  const actionCenterOpen = useRealismStore((s) => s.actionCenterOpen);
  const dismissBanner = useRealismStore((s) => s.dismissBanner);
  const setActionCenterOpen = useRealismStore((s) => s.setActionCenterOpen);
  const clearNotifications = useRealismStore((s) => s.clearNotifications);
  const openScreensaver = useRealismStore((s) => s.openScreensaver);
  const setLockOpen = useRealismStore((s) => s.setLockOpen);

  const [muted, setMuted] = useSimSetting<number>('Muted', 0);
  const [darkMode, setDarkMode] = useSimSetting<number>('DarkMode', 0);

  const isBalloonEra = era === '95' || era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isModern = era === '8' || era === '10' || era === '11';
  const bottomOffset = Math.max(36, ERA_CONFIG[era].taskbar.height + 10);

  return (
    <>
      {/* Phase 5A-F3: Floating USB and notification pills removed; integrated inside EraSystemTray & Action Center */}

      {/* Active Balloon / Aero Popup / Modern Toast */}
      {activeBanner && (
        <div
          data-testid="era-notification-banner"
          style={{ bottom: bottomOffset + 24, zIndex: Z_LAYERS.flyout + 18 }}
          className={
            isBalloonEra
              ? 'fixed right-4 w-[290px] max-w-[90vw] bg-[#FFFFE1] text-black border border-black rounded-md p-3 shadow-[3px_3px_0_rgba(0,0,0,0.35)] text-xs select-none'
              : isAero
                ? 'fixed right-4 w-[300px] max-w-[90vw] bg-slate-900/82 text-white border border-white/60 rounded-lg p-3 shadow-2xl backdrop-blur-xl text-xs select-none'
                : 'fixed right-4 w-[310px] max-w-[90vw] bg-slate-900/92 text-slate-100 border border-white/15 rounded-xl p-3.5 shadow-2xl backdrop-blur-2xl text-xs select-none'
          }
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 font-bold">
              <span className="w-4 h-4 rounded-full bg-sky-500 text-white text-[10px] flex items-center justify-center shrink-0">
                i
              </span>
              <span>{activeBanner.title}</span>
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              className="w-4 h-4 flex items-center justify-center rounded hover:bg-black/15 cursor-pointer font-bold"
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
          <p className="mt-1.5 leading-snug opacity-90">{activeBanner.body}</p>
          {isBalloonEra && (
            <div className="absolute -bottom-2 right-7 w-3 h-3 bg-[#FFFFE1] border-r border-b border-black rotate-45" />
          )}
        </div>
      )}

      {/* Modern Action Center Slide-Over Drawer (8 / 10 / 11) */}
      {isModern && actionCenterOpen && (
        <div
          data-testid="action-center-drawer"
          className="fixed top-2 right-2 w-[310px] max-w-[92vw] rounded-2xl bg-slate-950/90 text-slate-100 border border-white/15 shadow-2xl backdrop-blur-2xl p-4 flex flex-col gap-3 text-xs select-none"
          style={{ bottom: ERA_CONFIG[era].taskbar.height + 10, zIndex: Z_LAYERS.flyout + 16 }}
        >
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="font-semibold text-sm">Action Center</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearNotifications}
                className="text-[11px] text-sky-300 hover:underline cursor-pointer"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => setActionCenterOpen(false)}
                className="w-6 h-6 rounded hover:bg-white/10 cursor-pointer"
              >
                ×
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2">
            {notifications.length === 0 ? (
              <div className="text-slate-400 text-center py-8">No new notifications</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-2.5 rounded-xl bg-white/[0.06] border border-white/10">
                  <div className="flex justify-between gap-2 font-semibold">
                    <span>{n.title}</span>
                    <span className="text-[10px] text-slate-400">{n.time}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">{n.body}</p>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setMuted(muted === 1 ? 0 : 1)}
              className={`p-2 rounded-lg border text-left cursor-pointer ${
                muted !== 1 ? 'bg-sky-500/25 border-sky-400/50' : 'bg-white/5 border-white/10'
              }`}
            >
              Audio: {muted === 1 ? 'Muted' : 'ON'}
            </button>
            <button
              type="button"
              onClick={() => setDarkMode(darkMode === 1 ? 0 : 1)}
              className={`p-2 rounded-lg border text-left cursor-pointer ${
                darkMode === 1 ? 'bg-sky-500/25 border-sky-400/50' : 'bg-white/5 border-white/10'
              }`}
            >
              Mode: {darkMode === 1 ? 'Dark' : 'Light'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActionCenterOpen(false);
                openScreensaver();
              }}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-left cursor-pointer"
            >
              Screensaver
            </button>
            <button
              type="button"
              onClick={() => {
                setActionCenterOpen(false);
                setLockOpen(true);
              }}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-left cursor-pointer"
            >
              Lock Screen
            </button>
          </div>
        </div>
      )}
    </>
  );
};
