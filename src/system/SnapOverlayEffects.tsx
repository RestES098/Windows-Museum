import React, { useState } from 'react';
import { playSnapPop } from '../browser/retroBrowserAudio';
import { useRealismStore } from '../components/realismStore';
import { workArea } from '../kernel/geometry';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { SnapLayoutId, SnapZone } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import {
  SNAP_LAYOUT_DEFS,
  computeExtendedSnapBounds,
  computeWin11LayoutSlots,
  supportsAeroSnap,
} from '../system/windowSnapEngine';

interface SnapGhostOverlayProps {
  zone: SnapZone | null;
}

/**
 * Era-authentic translucent snap preview ghost rectangle projected during drag-to-edge Aero Snap.
 * Crystal Aero Glass pulse in Vista/7, razor-sharp Metro outline in 8, Fluent Acrylic/Mica blur in 10/11.
 */
export const SnapGhostOverlay: React.FC<SnapGhostOverlayProps> = ({ zone }) => {
  const era = useSystem((s) => s.era);
  if (!zone || !supportsAeroSnap(era)) return null;

  const vp = {
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  };
  const rect = computeExtendedSnapBounds(zone, workArea(vp, era));
  const isAero = era === 'vista' || era === '7';
  const isMetro = era === '8';
  const isWin11 = era === '11';

  return (
    <div
      data-testid="snap-ghost-overlay"
      data-snap-zone={zone}
      className="fixed pointer-events-none transition-all duration-150 ease-out"
      style={{
        left: rect.x + (isMetro ? 4 : 6),
        top: rect.y + (isMetro ? 4 : 6),
        width: Math.max(0, rect.w - (isMetro ? 8 : 12)),
        height: Math.max(0, rect.h - (isMetro ? 8 : 12)),
        zIndex: Z_LAYERS.snapPreview,
        borderRadius: isWin11 ? '10px' : isAero ? '6px' : isMetro ? '0px' : '4px',
        border: isMetro
          ? '2px solid rgba(0, 173, 239, 0.95)'
          : isAero
            ? '1.5px solid rgba(255, 255, 255, 0.92)'
            : isWin11
              ? '1.5px solid rgba(186, 230, 253, 0.85)'
              : '1.5px solid rgba(255, 255, 255, 0.7)',
        background: isMetro
          ? 'rgba(0, 173, 239, 0.14)'
          : isAero
            ? 'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(125,211,252,0.18) 50%, rgba(14,165,233,0.16) 100%)'
            : isWin11
              ? 'rgba(226, 232, 240, 0.22)'
              : 'rgba(148, 163, 184, 0.22)',
        backdropFilter: isMetro ? 'none' : isWin11 ? 'blur(18px) saturate(140%)' : 'blur(8px)',
        boxShadow: isAero
          ? 'inset 0 1px 0 rgba(255,255,255,0.85), 0 0 28px rgba(56,189,248,0.42)'
          : isMetro
            ? 'none'
            : '0 8px 32px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.35)',
      }}
    >
      {isAero && (
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-[5px] animate-pulse"
          style={{
            background:
              'linear-gradient(120deg, transparent 20%, rgba(255,255,255,0.28) 48%, transparent 72%)',
          }}
        />
      )}
    </div>
  );
};

interface SnapLayoutsFlyoutProps {
  windowId: string;
  onClose: () => void;
}

/**
 * Windows 11 Maximize-button Snap Layouts hover flyout with 4 clickable layout grids.
 * Plays a crisp snap detent sound respecting global Mute.
 */
export const SnapLayoutsFlyout: React.FC<SnapLayoutsFlyoutProps> = ({ windowId, onClose }) => {
  const snapToSlot = useWindowManager((s) => s.snapToSlot);
  const lang = useRealismStore((s) => s.lang);
  const [muted] = useSimSetting<number>('Muted', 0);
  const isFa = lang === 'fa';
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const handleSelectSlot = (layoutId: SnapLayoutId, slotIdx: number) => {
    const vp = { w: window.innerWidth, h: window.innerHeight };
    const slots = computeWin11LayoutSlots(layoutId, workArea(vp, '11'));
    const target = slots[slotIdx];
    if (target) {
      playSnapPop(muted === 1);
      snapToSlot(windowId, target);
    }
    onClose();
  };

  return (
    <div
      data-testid="win11-snap-layouts"
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className="absolute end-0 top-full mt-1.5 p-2.5 rounded-xl shadow-2xl border flex flex-col gap-2 select-none"
      style={{
        zIndex: 60,
        background: 'var(--menu-bg)',
        borderColor: 'rgba(148,163,184,0.32)',
        backdropFilter: 'blur(26px) saturate(140%)',
        boxShadow: '0 14px 36px rgba(0,0,0,0.32)',
      }}
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className="text-[10.5px] font-semibold opacity-85 px-0.5 flex items-center justify-between gap-3 whitespace-nowrap"
      >
        <span>{hoveredLabel ?? (isFa ? 'چیدمان‌های Snap ویندوز ۱۱' : 'Snap Layouts')}</span>
        <span className="text-[9px] opacity-55 font-mono">Win 11</span>
      </div>

      <div className="flex items-center gap-2" dir="ltr">
        {SNAP_LAYOUT_DEFS.map((diagram) => {
          const title = isFa ? diagram.labelFa : diagram.labelEn;
          return (
            <div
              key={diagram.id}
              title={title}
              onMouseEnter={() => setHoveredLabel(title)}
              onMouseLeave={() => setHoveredLabel(null)}
              className={`w-[68px] h-[46px] grid ${diagram.gridClass} gap-1 p-1 rounded-lg bg-slate-500/12 border border-slate-500/25`}
            >
              {diagram.slotClasses.map((cls, idx) => (
                <button
                  key={`${diagram.id}-${idx}`}
                  type="button"
                  data-snap-slot={`${diagram.id}-${idx}`}
                  aria-label={`${title} ${idx + 1}`}
                  onClick={() => handleSelectSlot(diagram.id, idx)}
                  className={`${cls} rounded-[3.5px] bg-slate-400/40 hover:bg-[#0067C0] border border-slate-500/45 hover:border-[#60CDFF] transition-all cursor-pointer hover:scale-[1.03]`}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};
