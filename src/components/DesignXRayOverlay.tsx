import React from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

export const DesignXRayOverlay: React.FC = () => {
  const era = useSystem((s) => s.era);
  const xray = useSystem((s) => s.xray);
  if (!xray) return null;

  const cfg = ERA_CONFIG[era];
  const dna = cfg.designDNA;

  return (
    <div
      data-testid="xray-hud"
      className="fixed left-3 bottom-14 w-72 p-3 rounded-lg bg-slate-950/90 text-cyan-100 border border-cyan-400/60 shadow-2xl font-mono text-[11px] pointer-events-auto"
      style={{ zIndex: Z_LAYERS.xray }}
    >
      <div className="flex items-center justify-between border-b border-cyan-500/30 pb-1 mb-1.5">
        <span className="font-bold text-cyan-300">DESIGN DNA X-RAY</span>
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-900/70 text-cyan-200">
          {cfg.label} ({cfg.year})
        </span>
      </div>
      <div className="space-y-1 text-[10px] leading-snug">
        <div><span className="text-cyan-400">Shell:</span> {cfg.shellKind} · overlap={String(cfg.overlap)} · snap={String(cfg.snap)}</div>
        <div><span className="text-cyan-400">Taskbar:</span> {cfg.taskbar.position} ({cfg.taskbar.height}px) · titlebar {cfg.titlebarHeight}px</div>
        <div><span className="text-cyan-400">Shadows:</span> {dna.shadow}</div>
        <div><span className="text-cyan-400">Backdrop:</span> {dna.blur}</div>
        <div><span className="text-cyan-400">Color Depth:</span> {dna.colorDepth}</div>
        <div><span className="text-cyan-400">Typography:</span> {dna.typography}</div>
        <div><span className="text-cyan-400">Geometry:</span> {dna.cornerRadius}</div>
        <div className="pt-1 text-cyan-300/80 border-t border-cyan-500/20">{dna.notes}</div>
      </div>
    </div>
  );
};
