import React, { useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { layoutSlots, workArea } from '../kernel/geometry';
import { SnapLayoutId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';

interface SnapLayoutsMenuProps {
  windowId: string;
  onClose: () => void;
}

const LAYOUT_DIAGRAMS: Array<{
  id: SnapLayoutId;
  label: { en: string; fa: string };
  gridClass: string;
  slotClasses: string[];
}> = [
  {
    id: '50-50',
    label: { en: '50 / 50 Split', fa: 'تقسیم مساوی ۵۰/۵۰' },
    gridClass: 'grid-cols-2 grid-rows-1',
    slotClasses: ['', ''],
  },
  {
    id: '66-33',
    label: { en: '65 / 35 Asymmetric', fa: 'نامتقارن ۶۵/۳۵' },
    gridClass: 'grid-cols-3 grid-rows-1',
    slotClasses: ['col-span-2', 'col-span-1'],
  },
  {
    id: '3col',
    label: { en: '3-Pane Layout', fa: 'چیدمان ۳ ستونه' },
    gridClass: 'grid-cols-3 grid-rows-1',
    slotClasses: ['', '', ''],
  },
  {
    id: '4quad',
    label: { en: '2×2 Quad Grid', fa: 'شبکه چهارتایی ۲×۲' },
    gridClass: 'grid-cols-2 grid-rows-2',
    slotClasses: ['', '', '', ''],
  },
];

export const SnapLayoutsMenu: React.FC<SnapLayoutsMenuProps> = ({ windowId, onClose }) => {
  const snapToSlot = useWindowManager((s) => s.snapToSlot);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const handleSelectSlot = (layoutId: SnapLayoutId, slotIdx: number) => {
    const vp = { w: window.innerWidth, h: window.innerHeight };
    const slots = layoutSlots(layoutId, workArea(vp, '11'));
    const target = slots[slotIdx];
    if (target) {
      snapToSlot(windowId, target);
    }
    onClose();
  };

  return (
    <div
      data-testid="win11-snap-layouts"
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className="absolute right-1 top-8 p-2.5 rounded-xl shadow-2xl border flex flex-col gap-1.5 select-none"
      style={{
        zIndex: 45,
        background: 'var(--menu-bg)',
        borderColor: 'rgba(128,128,128,0.28)',
        backdropFilter: 'blur(24px)',
      }}
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className="text-[10px] font-semibold opacity-75 px-0.5 flex items-center justify-between gap-2"
      >
        <span>{hoveredLabel ?? (isFa ? 'چیدمان پنجره‌های ویندوز ۱۱' : 'Snap Layouts')}</span>
      </div>

      <div className="flex items-center gap-2">
        {LAYOUT_DIAGRAMS.map((diagram) => {
          const title = isFa ? diagram.label.fa : diagram.label.en;
          return (
            <div
              key={diagram.id}
              title={title}
              onMouseEnter={() => setHoveredLabel(title)}
              onMouseLeave={() => setHoveredLabel(null)}
              className={`w-16 h-11 grid ${diagram.gridClass} gap-1 p-1 rounded-md bg-black/5 border border-black/10`}
            >
              {diagram.slotClasses.map((cls, idx) => (
                <button
                  key={`${diagram.id}-${idx}`}
                  type="button"
                  data-snap-slot={`${diagram.id}-${idx}`}
                  onClick={() => handleSelectSlot(diagram.id, idx)}
                  className={`${cls} rounded-[3px] bg-slate-400/45 hover:bg-[#0067C0] border border-slate-500/40 hover:border-[#0067C0] transition-colors cursor-pointer`}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};
