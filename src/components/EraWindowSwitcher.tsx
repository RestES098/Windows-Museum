import React from 'react';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const EraWindowSwitcher: React.FC = () => {
  const era = useSystem((s) => s.era);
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
  const isClassic = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isModern = era === '8' || era === '10' || era === '11';

  const pick = (id: string) => {
    setSwitcher({ open: false });
    restore(id);
  };

  return (
    <div
      data-testid="era-window-switcher"
      className="fixed inset-0 flex items-center justify-center pointer-events-auto"
      style={{ zIndex: Z_LAYERS.altTab + 5 }}
      onPointerDown={() => setSwitcher({ open: false })}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={
          isClassic
            ? 'p-4 bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[6px_6px_0_rgba(0,0,0,0.45)] max-w-[90vw]'
            : isAero
              ? 'p-5 rounded-xl bg-slate-900/75 text-white border border-white/55 shadow-[0_24px_60px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl max-w-[90vw]'
              : 'p-5 rounded-2xl bg-slate-900/88 text-white border border-white/15 shadow-2xl backdrop-blur-2xl max-w-[90vw]'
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
                        selected ? 'outline-2 outline-[#000080] bg-white/50' : 'hover:bg-white/30'
                      }`
                    : `w-36 p-2.5 rounded-xl border flex flex-col items-center gap-2 ${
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
              : 'text-slate-200 border-t border-white/15 pt-2.5'
          }`}
        >
          {activeWin.title}
        </div>
      </div>
    </div>
  );
};
