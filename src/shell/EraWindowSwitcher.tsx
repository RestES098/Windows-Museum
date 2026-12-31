import React from 'react';
import { useRealismStore } from '../components/realismStore';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';

export const EraWindowSwitcher: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const open = useRealismStore((s) => s.switcherOpen);
  const ids = useRealismStore((s) => s.switcherIds);
  const selectedIndex = useRealismStore((s) => s.switcherIndex);
  const setSwitcher = useRealismStore((s) => s.setSwitcher);

  const windows = useWindowManager((s) => s.windows);
  const restore = useWindowManager((s) => s.restore);
  const close = useWindowManager((s) => s.close);

  if (!open || ids.length === 0) return null;

  const list = ids
    .map((id) => windows.find((w) => w.id === id))
    .filter((w): w is NonNullable<typeof w> => Boolean(w));

  if (list.length === 0) return null;

  const activeWin = list[selectedIndex % list.length] ?? list[0];
  const isFa = lang === 'fa';
  const isWin31 = era === '1.0' || era === '3.1';
  const isClassic = era === '95' || era === 'xp';
  const isModern = era === '8' || era === '10' || era === '11';

  const pick = (id: string) => {
    setSwitcher({ open: false });
    restore(id);
  };

  return (
    <div
      data-testid="era-window-switcher"
      className="fixed inset-0 flex items-center justify-center pointer-events-auto bg-black/20"
      style={{ zIndex: Z_LAYERS.altTab + 5 }}
      onPointerDown={() => setSwitcher({ open: false })}
    >
      {/* Win 1.0 / 3.1 Classic Centered White/Black Fast-Switch Title Box */}
      {isWin31 ? (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="min-w-[290px] max-w-[88vw] bg-white text-black border-2 border-black shadow-[4px_4px_0_#000] p-3 text-center space-y-2 select-none"
        >
          <div className="flex items-center justify-center gap-2">
            <EraIcon kind={APP_META[activeWin.appId].icon} size={24} era={era} />
            <span className="font-bold text-xs">{activeWin.title}</span>
          </div>
          <div className="flex flex-wrap justify-center gap-1.5 pt-1 border-t border-black/25">
            {list.map((w, idx) => (
              <button
                key={w.id}
                type="button"
                onClick={() => pick(w.id)}
                className={`px-2 py-0.5 text-[11px] border cursor-pointer ${
                  idx === selectedIndex % list.length
                    ? 'bg-black text-white border-black font-bold'
                    : 'bg-[#C0C0C0] text-black border-black'
                }`}
              >
                {w.title}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={
            isClassic
              ? 'p-4 bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[6px_6px_0_rgba(0,0,0,0.45)] max-w-[90vw]'
              : 'p-5 rounded-2xl bg-slate-900/90 text-white border border-white/15 shadow-2xl backdrop-blur-2xl max-w-[90vw]'
          }
        >
          <div className="flex flex-wrap items-center justify-center gap-3">
            {list.map((w, idx) => {
              const selected = idx === selectedIndex % list.length;
              const meta = APP_META[w.appId];
              return (
                <div
                  key={w.id}
                  onClick={() => pick(w.id)}
                  className={`group relative cursor-pointer transition-all ${
                    isClassic
                      ? `w-16 h-16 flex items-center justify-center ${
                          selected ? 'outline-2 outline-[#000080] bg-white/60' : 'hover:bg-white/30'
                        }`
                      : `w-40 p-2.5 rounded-xl border flex flex-col items-center gap-2 ${
                          selected
                            ? 'bg-sky-500/25 border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                            : 'bg-white/[0.06] border-white/10 hover:bg-white/15'
                        }`
                  }`}
                >
                  {isModern && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void close(w.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-white/15 hover:bg-rose-500 text-[10px] flex items-center justify-center cursor-pointer"
                      aria-label={`Close ${w.title}`}
                    >
                      ×
                    </button>
                  )}
                  <EraIcon kind={meta.icon} size={isClassic ? 32 : 36} era={era} />
                  {!isClassic && (
                    <span className="text-[11px] font-medium truncate w-full text-center">{w.title}</span>
                  )}
                </div>
              );
            })}
          </div>

          <div
            className={`mt-3 px-3 py-1.5 text-xs font-semibold text-center truncate ${
              isClassic
                ? 'border border-inset border-[#808080] bg-[#DFDFDF] text-black'
                : 'text-sky-200 border-t border-white/10 pt-2'
            }`}
          >
            {activeWin.title}
          </div>
          <div className="mt-1 text-[10px] text-center opacity-65">
            {isFa
              ? 'کلیک برای انتخاب · Alt+Q / Alt+W جابه‌جایی · Esc بستن'
              : 'Click window to focus · Alt+Q / Alt+W cycle · Esc to close'}
          </div>
        </div>
      )}
    </div>
  );
};
