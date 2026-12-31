import React, { useEffect } from 'react';
import { playSnapPop } from '../browser/retroBrowserAudio';
import { useRealismStore } from '../components/realismStore';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { WindowState } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { emitOsNotification } from './EraNotificationToast';
import { MAX_VIRTUAL_DESKTOPS, supportsVirtualDesktops } from './windowSnapEngine';

/** Mini styled preview wirecard representing a window inside Aero/Task View thumbnails. */
const MiniWindowArt: React.FC<{ win: WindowState; era: ReturnType<typeof useSystem.getState>['era'] }> = ({
  win,
  era,
}) => {
  const meta = APP_META[win.appId];
  const barBg =
    era === 'vista'
      ? 'linear-gradient(90deg, #0D9488, #1E3A8A)'
      : era === '7'
        ? 'linear-gradient(90deg, #0284C7, #38BDF8)'
        : era === '8'
          ? '#00ADEF'
          : era === '11'
            ? 'rgba(30,41,59,0.92)'
            : '#1E293B';

  return (
    <div className="w-full h-16 rounded-md overflow-hidden border border-white/25 bg-slate-950/75 flex flex-col">
      <div
        className="h-3.5 px-1.5 flex items-center justify-between text-[7.5px] text-white/90"
        style={{ background: barBg }}
      >
        <span className="truncate font-semibold">{win.title}</span>
        <span className="opacity-70 shrink-0">□ ×</span>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center gap-0.5 bg-gradient-to-br from-slate-900/90 to-slate-800/80">
        <EraIcon kind={meta.icon} size={22} />
        <span className="text-[8px] font-mono text-slate-400">
          {win.minimized ? 'Minimized' : `${win.w}×${win.h}`}
        </span>
      </div>
    </div>
  );
};

/**
 * 9-Era Adaptive Alt+Tab / Task View Overlay with Real Virtual Desktops for Windows 10 & 11.
 * Reads state from useRealismStore (`switcherOpen`, `switcherIds`, `switcherIndex`) so Alt+Q,
 * Alt+W, Ctrl+Alt+Tab, Taskbar Task View button, and ChronoDock all drive this unified switcher.
 */
export const TaskSwitcherOverlay: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const [muted] = useSimSetting<number>('Muted', 0);
  const open = useRealismStore((s) => s.switcherOpen);
  const ids = useRealismStore((s) => s.switcherIds);
  const selectedIndex = useRealismStore((s) => s.switcherIndex);
  const setSwitcher = useRealismStore((s) => s.setSwitcher);

  const windows = useWindowManager((s) => s.windows);
  const activeVirtualDesktop = useWindowManager((s) => s.activeVirtualDesktop);
  const virtualDesktops = useWindowManager((s) => s.virtualDesktops);
  const createVirtualDesktop = useWindowManager((s) => s.createVirtualDesktop);
  const switchVirtualDesktop = useWindowManager((s) => s.switchVirtualDesktop);
  const moveWindowToDesktop = useWindowManager((s) => s.moveWindowToDesktop);
  const restore = useWindowManager((s) => s.restore);
  const close = useWindowManager((s) => s.close);

  const isFa = lang === 'fa';
  const hasVD = supportsVirtualDesktops(era);

  // Build ordered window list respecting virtual desktops in Win 10/11
  const allDesktopWins = hasVD
    ? windows.filter((w) => (w.virtualDesktopId ?? 1) === activeVirtualDesktop)
    : windows;

  const list: WindowState[] = (() => {
    const idOrdered = ids
      .map((id) => allDesktopWins.find((w) => w.id === id))
      .filter((w): w is WindowState => Boolean(w));
    const missing = allDesktopWins.filter((w) => !idOrdered.some((x) => x.id === w.id));
    return [...idOrdered, ...missing];
  })();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setSwitcher({ open: false });
        return;
      }
      if (list.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey)) {
        e.preventDefault();
        e.stopPropagation();
        setSwitcher({
          open: true,
          ids: list.map((w) => w.id),
          index: (selectedIndex + 1) % list.length,
        });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey)) {
        e.preventDefault();
        e.stopPropagation();
        setSwitcher({
          open: true,
          ids: list.map((w) => w.id),
          index: (selectedIndex - 1 + list.length) % list.length,
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const picked = list[selectedIndex % list.length];
        setSwitcher({ open: false });
        if (picked) {
          playSnapPop(muted === 1);
          restore(picked.id);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, list, selectedIndex, setSwitcher, restore, muted]);

  if (!open) return null;
  if (!hasVD && list.length === 0) return null;

  const safeIdx = list.length > 0 ? selectedIndex % list.length : 0;
  const activeWin = list[safeIdx] ?? null;

  const isCoolSwitch = era === '1.0' || era === '3.1';
  const isClassic = era === '95' || era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin8 = era === '8';

  const pick = (id: string) => {
    setSwitcher({ open: false });
    playSnapPop(muted === 1);
    restore(id);
  };

  const handleMoveDesktop = (win: WindowState, targetDesktop: number) => {
    moveWindowToDesktop(win.id, targetDesktop);
    emitOsNotification({
      title: isFa ? `انتقال به دسکتاپ ${targetDesktop}` : `Moved to Desktop ${targetDesktop}`,
      body: isFa
        ? `«${win.title}» به دسکتاپ مجازی ${targetDesktop} منتقل شد.`
        : `"${win.title}" moved to virtual Desktop ${targetDesktop}.`,
      appName: 'Task View',
      iconKind: 'system',
    });
  };

  const handleSwitchDesktop = (deskId: number) => {
    playSnapPop(muted === 1);
    switchVirtualDesktop(deskId);
    const deskWins = windows
      .filter((w) => (w.virtualDesktopId ?? 1) === deskId)
      .sort((a, b) => b.z - a.z)
      .map((w) => w.id);
    setSwitcher({ open: true, ids: deskWins, index: 0 });
  };

  const handleNewDesktop = () => {
    const newId = createVirtualDesktop();
    if (newId) {
      playSnapPop(muted === 1);
      emitOsNotification({
        title: isFa ? `دسکتاپ مجازی ${newId} ساخته شد` : `Created Desktop ${newId}`,
        body: isFa
          ? 'پنجره‌ها را از Task View بین دسکتاپ‌ها جابه‌جا کنید.'
          : 'Switch desktops or move open windows between them anytime.',
        appName: 'Task View',
        iconKind: 'system',
      });
    }
  };

  // Win 8 Left-Edge Dark Metro App Rail
  if (isWin8) {
    return (
      <div
        data-testid="era-window-switcher"
        className="fixed inset-0 bg-black/25"
        style={{ zIndex: Z_LAYERS.altTab + 8 }}
        onPointerDown={() => setSwitcher({ open: false })}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed left-0 top-0 bottom-0 w-52 bg-[#111111]/95 border-r border-[#00ADEF]/60 p-3 flex flex-col gap-2.5 shadow-2xl overflow-y-auto"
        >
          <div className="text-[11px] font-semibold tracking-wide text-[#00ADEF] uppercase pb-1 border-b border-white/10">
            {isFa ? 'برنامه‌های باز (Metro)' : 'Open Apps · Metro'}
          </div>
          {list.map((w, idx) => {
            const selected = idx === safeIdx;
            return (
              <div
                key={w.id}
                onClick={() => pick(w.id)}
                className={`group relative p-2 border-2 cursor-pointer transition-all ${
                  selected
                    ? 'border-[#00ADEF] bg-[#00ADEF]/20'
                    : 'border-white/15 bg-white/[0.06] hover:border-white/40'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void close(w.id);
                  }}
                  aria-label={`Close ${w.title}`}
                  className="opacity-0 group-hover:opacity-100 absolute top-1 end-1 w-4 h-4 bg-rose-600 text-white text-[10px] leading-none flex items-center justify-center cursor-pointer"
                >
                  ×
                </button>
                <MiniWindowArt win={w} era={era} />
                <div className="mt-1.5 text-[10.5px] font-medium text-white truncate">{w.title}</div>
              </div>
            );
          })}
          <div className="mt-auto pt-2 text-[9.5px] text-slate-400">
            {isFa ? 'Alt+Q جابه‌جایی · Esc بستن' : 'Alt+Q cycle · Esc close'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="era-window-switcher"
      className="fixed inset-0 flex flex-col items-center justify-center p-4"
      style={{
        zIndex: Z_LAYERS.altTab + 8,
        background: hasVD ? 'rgba(6, 10, 20, 0.58)' : 'rgba(0, 0, 0, 0.25)',
        backdropFilter: hasVD ? 'blur(18px)' : isAero ? 'blur(4px)' : undefined,
      }}
      onPointerDown={() => setSwitcher({ open: false })}
    >
      {/* Win 1.0 / 3.1 Classic CoolSwitch Title Box */}
      {isCoolSwitch ? (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="min-w-[300px] max-w-[90vw] bg-white text-black border-2 border-black shadow-[5px_5px_0_#000] p-3 text-center space-y-2 select-none"
        >
          <div className="text-[10px] font-bold tracking-wider uppercase text-slate-600 border-b border-black/20 pb-1">
            {era === '1.0' ? 'MS-DOS Task Switch' : 'CoolSwitch · Windows 3.1'}
          </div>
          {activeWin && (
            <div className="flex items-center justify-center gap-2 py-1">
              <EraIcon kind={APP_META[activeWin.appId].icon} size={24} />
              <span className="font-bold text-xs truncate max-w-[260px]">{activeWin.title}</span>
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-1.5 pt-1 border-t border-black/20">
            {list.map((w, idx) => (
              <button
                key={w.id}
                type="button"
                onClick={() => pick(w.id)}
                className={`px-2 py-0.5 text-[11px] border cursor-pointer ${
                  idx === safeIdx
                    ? 'bg-black text-white border-black font-bold'
                    : 'bg-[#C0C0C0] text-black border-black hover:bg-neutral-300'
                }`}
              >
                {w.title}
              </button>
            ))}
          </div>
        </div>
      ) : isClassic ? (
        /* Win 95 / 98 / XP Chiseled Icon Strip */
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={
            era === 'xp'
              ? 'p-4 bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-lg shadow-2xl max-w-[92vw]'
              : 'p-4 bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[6px_6px_0_rgba(0,0,0,0.45)] max-w-[92vw]'
          }
        >
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {list.map((w, idx) => {
              const selected = idx === safeIdx;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => pick(w.id)}
                  className={`w-16 h-16 flex items-center justify-center cursor-pointer transition-colors ${
                    selected
                      ? era === 'xp'
                        ? 'outline-2 outline-[#316AC5] bg-[#316AC5]/15 rounded'
                        : 'outline-2 outline-[#000080] bg-white/70'
                      : 'hover:bg-white/40'
                  }`}
                  title={w.title}
                >
                  <EraIcon kind={APP_META[w.appId].icon} size={34} />
                </button>
              );
            })}
          </div>
          {activeWin && (
            <div
              className={
                era === 'xp'
                  ? 'mt-3 px-3 py-1.5 text-xs font-bold text-center truncate rounded bg-white border border-[#7F9DB9] text-[#003399]'
                  : 'mt-3 px-3 py-1.5 text-xs font-bold text-center truncate border border-inset border-[#808080] bg-[#DFDFDF] text-black'
              }
            >
              {activeWin.title}
            </div>
          )}
        </div>
      ) : (
        /* Vista / 7 Aero Glass Strip & Win 10 / 11 Task View + Virtual Desktops */
        <div
          onPointerDown={(e) => e.stopPropagation()}
          dir={isFa ? 'rtl' : 'ltr'}
          className={`w-full max-w-[920px] max-h-[82vh] flex flex-col gap-4 p-5 text-white border shadow-2xl overflow-y-auto ${
            era === '11'
              ? 'rounded-2xl bg-slate-900/86 border-white/15'
              : isAero
                ? 'rounded-2xl bg-slate-900/72 border-sky-200/50'
                : 'rounded-lg bg-slate-950/88 border-white/15'
          }`}
          style={{ backdropFilter: 'blur(22px)' }}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-sky-200">
                {hasVD
                  ? isFa
                    ? `نمای وظایف (Task View) — دسکتاپ ${activeVirtualDesktop}`
                    : `Task View — Desktop ${activeVirtualDesktop}`
                  : isFa
                    ? 'جابه‌جایی بین پنجره‌ها (Aero Glass)'
                    : 'Window Switcher · Aero Glass'}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                {list.length} {isFa ? 'پنجره' : 'open'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSwitcher({ open: false })}
              className="w-6 h-6 rounded-md bg-white/10 hover:bg-rose-500 text-xs font-bold flex items-center justify-center cursor-pointer"
              aria-label="Close switcher"
            >
              ×
            </button>
          </div>

          {list.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-1">
              <div className="font-semibold text-slate-200">
                {isFa
                  ? `هیچ پنجره‌ای در دسکتاپ ${activeVirtualDesktop} باز نیست`
                  : `No open windows on Desktop ${activeVirtualDesktop}`}
              </div>
              <div>
                {isFa
                  ? 'برنامه‌ای باز کنید یا به دسکتاپ دیگر بروید.'
                  : 'Launch an app here or switch to another virtual desktop below.'}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {list.map((w, idx) => {
                const selected = idx === safeIdx;
                const otherDesktops = virtualDesktops.filter((d) => d !== activeVirtualDesktop);
                return (
                  <div
                    key={w.id}
                    onClick={() => pick(w.id)}
                    className={`group relative p-2 rounded-xl border flex flex-col gap-1.5 cursor-pointer transition-all ${
                      selected
                        ? 'bg-sky-500/22 border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.35)] scale-[1.02]'
                        : 'bg-white/[0.06] border-white/12 hover:bg-white/[0.12] hover:border-white/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void close(w.id);
                      }}
                      aria-label={`Close ${w.title}`}
                      className="opacity-0 group-hover:opacity-100 absolute top-1.5 end-1.5 z-10 w-5 h-5 rounded-full bg-black/65 hover:bg-rose-500 text-white text-[11px] flex items-center justify-center cursor-pointer transition-opacity"
                    >
                      ×
                    </button>

                    <MiniWindowArt win={w} era={era} />

                    <div className="flex items-center gap-1.5 min-w-0 px-0.5">
                      <EraIcon kind={APP_META[w.appId].icon} size={13} className="shrink-0" />
                      <span className="text-[11px] font-semibold truncate">{w.title}</span>
                    </div>

                    {hasVD && otherDesktops.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5" onClick={(e) => e.stopPropagation()}>
                        {otherDesktops.map((deskId) => (
                          <button
                            key={deskId}
                            type="button"
                            onClick={() => handleMoveDesktop(w, deskId)}
                            className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-sky-500/60 border border-white/15 text-[9.5px] font-medium text-sky-100 cursor-pointer transition-colors"
                          >
                            {isFa ? `انتقال ← D${deskId}` : `Move → D${deskId}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Windows 10 & 11 Real Virtual Desktops Switcher Bar */}
          {hasVD && (
            <div className="pt-3 border-t border-white/12 flex flex-wrap items-center justify-center gap-2.5">
              {virtualDesktops.map((deskId) => {
                const count = windows.filter((w) => (w.virtualDesktopId ?? 1) === deskId).length;
                const isActiveDesk = deskId === activeVirtualDesktop;
                return (
                  <button
                    key={deskId}
                    type="button"
                    data-virtual-desktop-btn={deskId}
                    onClick={() => handleSwitchDesktop(deskId)}
                    className={`w-36 h-20 rounded-xl border p-2 flex flex-col justify-between text-start cursor-pointer transition-all ${
                      isActiveDesk
                        ? 'bg-sky-500/25 border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                        : 'bg-white/[0.06] border-white/15 hover:bg-white/[0.12]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10.5px] font-bold">
                      <span>{isFa ? `دسکتاپ ${deskId}` : `Desktop ${deskId}`}</span>
                      <span className="text-[9.5px] font-mono opacity-80">{count}</span>
                    </div>
                    <div className="flex gap-1">
                      {Array.from({ length: Math.min(4, count) }).map((_, i) => (
                        <span key={i} className="w-5 h-3.5 rounded-sm bg-sky-300/45 border border-white/30" />
                      ))}
                      {count === 0 && (
                        <span className="text-[9px] opacity-55">
                          {isFa ? 'خالی' : 'Empty'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}

              {virtualDesktops.length < MAX_VIRTUAL_DESKTOPS && (
                <button
                  type="button"
                  data-testid="new-virtual-desktop-btn"
                  onClick={handleNewDesktop}
                  className="w-36 h-20 rounded-xl border border-dashed border-white/30 hover:border-sky-400 bg-white/[0.03] hover:bg-sky-500/15 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <span className="text-xl leading-none text-sky-300">+</span>
                  <span className="text-[10.5px] font-semibold">
                    {isFa ? 'دسکتاپ جدید' : 'New Desktop'}
                  </span>
                </button>
              )}
            </div>
          )}

          <div className="text-[10px] text-center text-slate-400">
            {isFa
              ? 'کلیک برای فعال‌سازی · Alt+Q / Ctrl+Alt+Tab جابه‌جایی · کلیدهای جهت‌دار / Enter · Esc بستن'
              : 'Click to focus · Alt+Q / Ctrl+Alt+Tab cycle · Arrows / Enter · Esc to dismiss'}
          </div>
        </div>
      )}
    </div>
  );
};
