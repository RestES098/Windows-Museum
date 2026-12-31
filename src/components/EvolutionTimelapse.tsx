import React, { useEffect, useState } from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useRegistry } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { ERA_ORDER } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

const STEP_MS = 1330; // ~12 seconds across 9 eras

export const EvolutionTimelapse: React.FC = () => {
  const active = useRealismStore((s) => s.timelapseActive);
  const setActive = useRealismStore((s) => s.setTimelapseActive);
  const recordVisitedEra = useRealismStore((s) => s.recordVisitedEra);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!active) return;
    setIdx(0);
    const first = ERA_ORDER[0];
    useRegistry.getState().syncEraMetadata(first);
    useSystem.setState({ era: first, booting: null, startOpen: false, flip3DOpen: false, shutDownOpen: false });
    recordVisitedEra(first);

    let current = 0;
    const id = window.setInterval(() => {
      current += 1;
      if (current >= ERA_ORDER.length) {
        window.clearInterval(id);
        setActive(false);
        return;
      }
      const next = ERA_ORDER[current];
      setIdx(current);
      useRegistry.getState().syncEraMetadata(next);
      useSystem.setState({ era: next, booting: null, startOpen: false, flip3DOpen: false, shutDownOpen: false });
      recordVisitedEra(next);
    }, STEP_MS);

    return () => window.clearInterval(id);
  }, [active, setActive, recordVisitedEra]);

  if (!active) return null;

  const era = ERA_ORDER[idx] ?? '1.0';
  const cfg = ERA_CONFIG[era];

  return (
    <div
      data-testid="evolution-timelapse-pill"
      data-std-cursor="true"
      className="fixed bottom-14 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-2 rounded-full bg-slate-950/90 text-white border border-sky-400/50 shadow-[0_0_28px_rgba(56,189,248,0.45)] backdrop-blur-xl text-xs select-none"
      style={{ zIndex: Z_LAYERS.dock + 20 }}
    >
      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
      <span className="font-bold text-sky-300 tabular-nums">{cfg.year}</span>
      <span className="font-semibold">{cfg.label}</span>
      <span className="text-[10px] text-slate-400 tabular-nums">
        ({idx + 1}/{ERA_ORDER.length})
      </span>
      <button
        type="button"
        onClick={() => setActive(false)}
        className="ml-1 px-2.5 py-0.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer text-[11px]"
      >
        Stop
      </button>
    </div>
  );
};
