import React from 'react';
import { BaselineIcon } from '../../eras/baseline/icons';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useSystem } from '../../kernel/system';
import { useWindowManager } from '../../kernel/windowManager';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

export const Winver: React.FC<AppWindowProps> = ({ windowId }) => {
  const era = useSystem((s) => s.era);
  const close = useWindowManager((s) => s.close);
  const cfg = ERA_CONFIG[era];

  return (
    <div className="flex flex-col justify-between h-full p-4 text-xs">
      <div className="flex items-center gap-3 pb-3 border-b border-black/20">
        <BaselineIcon kind="winver" size={40} className="shrink-0" />
        <div>
          <div className="text-base font-bold">{cfg.label}</div>
          <div className="opacity-75">Microsoft Corporation ({cfg.year})</div>
        </div>
      </div>

      <div className="space-y-1.5 py-2 leading-relaxed">
        <div>{cfg.versionText}</div>
        <div>Copyright © 1985–2025 Microsoft Corporation.</div>
        {era === '3.1' ? (
          <div className="pt-1 space-y-0.5 font-mono text-[11px] opacity-90">
            <div>386 Enhanced Mode</div>
            <div>Memory: 3,840 KB Free</div>
            <div>System Resources: 86% Free</div>
          </div>
        ) : era === '1.0' ? (
          <div className="pt-1 font-mono text-[11px] opacity-90">
            Real Mode · 640 KB Conventional Memory
          </div>
        ) : (
          <div className="pt-1 opacity-80">
            Physical memory available to Windows: 65,536 KB (Temporal Hypervisor)
          </div>
        )}
      </div>

      <div className="flex justify-end pt-2">
        <button type="button" onClick={() => void close(windowId)} className="win-btn min-w-[76px]">
          OK
        </button>
      </div>
    </div>
  );
};
