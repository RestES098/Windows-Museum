import React from 'react';
import { layoutSlots, workArea } from '../kernel/geometry';
import { SnapLayoutId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';

interface SnapLayoutsPopupProps {
  windowId: string;
  onClose: () => void;
}

const LAYOUT_DIAGRAMS: Array<{
  id: SnapLayoutId;
  label: string;
  gridClass: string;
  slotClasses: string[];
}> = [
  {
    id: '50-50',
    label: '50 / 50 Split',
    gridClass: 'grid-cols-2 grid-rows-1',
    slotClasses: ['', ''],
  },
  {
    id: '66-33',
    label: '66 / 33 Split',
    gridClass: 'grid-cols-3 grid-rows-1',
    slotClasses: ['col-span-2', 'col-span-1'],
  },
  {
    id: '3col',
    label: '3 Columns',
    gridClass: 'grid-cols-3 grid-rows-1',
    slotClasses: ['', '', ''],
  },
  {
    id: '4quad',
    label: '4 Quadrants',
    gridClass: 'grid-cols-2 grid-rows-2',
    slotClasses: ['', '', '', ''],
  },
];

export const SnapLayoutsPopup: React.FC<SnapLayoutsPopupProps> = ({ windowId, onClose }) => {
  const snapToSlot = useWindowManager((s) => s.snapToSlot);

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
      className="absolute right-2 top-8 p-2.5 rounded-xl shadow-2xl border flex items-center gap-2.5 select-none"
      style={{
        zIndex: 40,
        background: 'var(--menu-bg)',
        borderColor: 'rgba(128,128,128,0.28)',
        backdropFilter: 'blur(24px)',
      }}
    >
      {LAYOUT_DIAGRAMS.map((diagram) => (
        <div
          key={diagram.id}
          title={diagram.label}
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
      ))}
    </div>
  );
};
