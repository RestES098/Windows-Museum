import React from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { snapBounds, workArea } from '../kernel/geometry';
import { useSystem } from '../kernel/system';
import { SnapZone } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';

interface SnapPreviewProps {
  zone: SnapZone | null;
}

export const SnapPreview: React.FC<SnapPreviewProps> = ({ zone }) => {
  const era = useSystem((s) => s.era);
  if (!zone || !ERA_CONFIG[era].snap) return null;

  const vp = {
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  };
  const rect = snapBounds(zone, workArea(vp, era));

  return (
    <div
      className="fixed pointer-events-none transition-all duration-150"
      style={{
        left: rect.x + 6,
        top: rect.y + 6,
        width: Math.max(0, rect.w - 12),
        height: Math.max(0, rect.h - 12),
        zIndex: Z_LAYERS.snapPreview,
        border: '2px solid rgba(255, 255, 255, 0.85)',
        background: 'rgba(130, 190, 255, 0.25)',
        backdropFilter: 'blur(6px)',
        borderRadius: era === '11' ? '10px' : '4px',
        boxShadow: '0 0 24px rgba(56, 189, 248, 0.35)',
      }}
    />
  );
};
