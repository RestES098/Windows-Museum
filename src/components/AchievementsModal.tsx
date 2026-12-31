import React, { useEffect } from 'react';
import { Z_LAYERS } from '../kernel/zLayers';
import { downloadNostalgiaPassportPng, getNostalgiaRank } from './nostalgiaCardExport';
import { ACHIEVEMENT_DEFS, useRealismStore } from './realismStore';

export const AchievementsModal: React.FC = () => {
  const open = useRealismStore((s) => s.achievementsOpen);
  const setOpen = useRealismStore((s) => s.setAchievementsOpen);
  const unlocked = useRealismStore((s) => s.unlockedAchievements);
  const lang = useRealismStore((s) => s.lang);
  const toast = useRealismStore((s) => s.achievementToast);
  const dismissToast = useRealismStore((s) => s.dismissAchievementToast);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  const count = unlocked.length;
  const total = ACHIEVEMENT_DEFS.length;
  const isFa = lang === 'fa';
  const rank = isFa ? getNostalgiaRank(count).fa : getNostalgiaRank(count).en;

  return (
    <>
      {/* Slide-in Achievement Unlocked Toast */}
      {toast && (
        <div
          data-testid="achievement-toast"
          data-std-cursor="true"
          onClick={() => {
            dismissToast();
            setOpen(true);
          }}
          className="fixed top-16 right-4 w-72 p-3 rounded-2xl bg-slate-950/95 text-white border border-amber-400/60 shadow-[0_0_28px_rgba(251,191,36,0.35)] backdrop-blur-xl flex items-center gap-3 cursor-pointer select-none"
          style={{ zIndex: Z_LAYERS.dock + 30 }}
        >
          <span className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-xl shrink-0">
            {toast.icon}
          </span>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Achievement Unlocked!
            </div>
            <div className="font-semibold text-xs truncate">{toast.title}</div>
            <div className="text-[10.5px] text-slate-300 truncate">{toast.desc}</div>
          </div>
        </div>
      )}

      {/* Achievements Passport Modal */}
      {open && (
        <div
          data-testid="achievements-passport-modal"
          data-std-cursor="true"
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          style={{ zIndex: 12050 }}
          onPointerDown={() => setOpen(false)}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[#090E1A]/95 text-slate-100 border border-amber-400/35 shadow-2xl backdrop-blur-2xl overflow-hidden text-xs select-none"
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <div className="text-base font-bold text-white flex items-center gap-2">
                  <span>Nostalgia Achievements Passport</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px]">
                    {count} / {total}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Rank: <span className="text-sky-300 font-semibold">{rank}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadNostalgiaPassportPng}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold text-[11px] cursor-pointer hover:brightness-110"
                >
                  {isFa ? 'دانلود کارت PNG' : 'Download Nostalgia Card (PNG)'}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-base cursor-pointer"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="px-5 pt-3">
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-sky-400 transition-all duration-300"
                  style={{ width: `${Math.round((count / total) * 100)}%` }}
                />
              </div>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ACHIEVEMENT_DEFS.map((a) => {
                const done = unlocked.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className={`p-3 rounded-xl border flex items-start gap-3 ${
                      done
                        ? 'bg-amber-500/12 border-amber-400/45 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-400 opacity-70'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0 ${
                        done ? 'bg-amber-500/25' : 'bg-white/5 grayscale'
                      }`}
                    >
                      {a.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs flex items-center gap-1.5">
                        <span>{a.title}</span>
                        {done && <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-emerald-400 shrink-0" aria-hidden="true"><path d="M2 6.2L4.8 9 10 3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                      </div>
                      <div className="text-[11px] opacity-80 mt-0.5 leading-snug">{a.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
