import React, { useEffect } from 'react';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const StickyKeysDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const open = useRealismStore((s) => s.stickyKeysOpen);
  const setOpen = useRealismStore((s) => s.setStickyKeysOpen);
  const pushNotification = useRealismStore((s) => s.pushNotification);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  useEffect(() => {
    if (!open) return;
    unlockAchievement('sticky-fingers');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';

  return (
    <div
      data-testid="sticky-keys-dialog"
      className="fixed inset-0 bg-black/35 flex items-center justify-center"
      style={{ zIndex: Z_LAYERS.flyout + 25 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[390px] max-w-[92vw] text-xs select-none shadow-2xl ${
          isClassic
            ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
            : era === 'xp'
              ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg'
              : 'bg-white text-slate-900 border border-slate-300 rounded-xl'
        }`}
      >
        <div
          className="flex items-center justify-between px-3 py-1.5 font-semibold"
          style={{
            background: isClassic ? '#000080' : era === 'xp' ? '#0054E3' : '#F1F5F9',
            color: isClassic || era === 'xp' ? '#FFFFFF' : '#0F172A',
          }}
        >
          <span>Sticky Keys</span>
          <button type="button" onClick={() => setOpen(false)} className="cursor-pointer">
            ×
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-start gap-3">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></svg>
            <div className="space-y-1.5">
              <div className="font-semibold">Do you want to turn on Sticky Keys?</div>
              <p className="opacity-80 leading-snug">
                Sticky Keys lets you use the Shift, Ctrl, Alt, or Windows Logo key by pressing one key at a
                time. The keyboard shortcut to turn on Sticky Keys is to press the Shift key 5 times.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                pushNotification('Sticky Keys Enabled', 'Classic 5x Shift accessibility shortcut triggered.');
              }}
              className="min-w-[74px] px-3 py-1 border border-neutral-500 bg-[#E1E1E1] text-black font-semibold cursor-pointer"
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-w-[74px] px-3 py-1 border border-neutral-500 bg-[#E1E1E1] text-black cursor-pointer"
            >
              No
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
