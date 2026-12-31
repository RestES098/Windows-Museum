import React, { useEffect, useState } from 'react';
import { BaselineIcon } from '../eras/baseline/icons';
import { APP_META } from '../kernel/appMeta';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';

export const BaselineTaskbar: React.FC = () => {
  const era = useSystem((s) => s.era);
  const windows = useWindowManager((s) => s.windows);
  const activeId = useWindowManager((s) => s.activeId);
  const focus = useWindowManager((s) => s.focus);
  const minimize = useWindowManager((s) => s.minimize);
  const restore = useWindowManager((s) => s.restore);
  const minimizeAll = useWindowManager((s) => s.minimizeAll);

  const [showSeconds] = useSimSetting<number>('ShowClockSeconds', 0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const ms = showSeconds ? 1000 : 15000;
    const timer = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(timer);
  }, [showSeconds]);

  const cfg = ERA_CONFIG[era];
  const timeText = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: showSeconds ? '2-digit' : undefined,
  });

  // Windows 1.0 bottom 64px icon tray for minimized windows
  if (era === '1.0') {
    const minimized = windows.filter((w) => w.minimized);
    return (
      <div
        data-testid="win1-icon-tray"
        className="fixed bottom-0 left-0 right-0 flex items-center gap-3 px-3 border-t border-black"
        style={{
          height: cfg.taskbar.height,
          zIndex: Z_LAYERS.taskbar,
          background: 'var(--taskbar-bg)',
          color: 'var(--taskbar-fg)',
        }}
      >
        {minimized.length === 0 ? (
          <span className="text-xs opacity-75">MS-DOS Icon Tray (minimized apps appear here)</span>
        ) : (
          minimized.map((w) => (
            <button
              key={w.id}
              type="button"
              onDoubleClick={() => restore(w.id)}
              onClick={() => restore(w.id)}
              className="flex flex-col items-center justify-center px-2 py-1 bg-white text-black border border-black cursor-pointer"
              title={`Restore ${w.title}`}
            >
              <BaselineIcon kind={APP_META[w.appId].icon} size={22} />
              <span className="text-[10px] max-w-[76px] truncate">{w.title}</span>
            </button>
          ))
        )}
      </div>
    );
  }

  // Windows 3.1 has no taskbar; minimized windows sit as desktop-edge icons
  if (era === '3.1') {
    const minimized = windows.filter((w) => w.minimized);
    if (minimized.length === 0) return null;
    return (
      <div
        className="fixed bottom-2 left-2 flex items-end gap-2 pointer-events-none"
        style={{ zIndex: Z_LAYERS.taskbar }}
      >
        {minimized.map((w) => (
          <button
            key={w.id}
            type="button"
            onDoubleClick={() => restore(w.id)}
            onClick={() => restore(w.id)}
            className="pointer-events-auto flex flex-col items-center gap-1 px-2 py-1 bg-white text-black border border-black cursor-pointer"
          >
            <BaselineIcon kind={APP_META[w.appId].icon} size={26} />
            <span className="text-[10px] max-w-[80px] truncate">{w.title}</span>
          </button>
        ))}
      </div>
    );
  }

  const isCentered = era === '11';

  return (
    <div
      data-testid="baseline-taskbar"
      className="fixed bottom-0 left-0 right-0 flex items-center justify-between px-2 border-t border-black/25"
      style={{
        height: cfg.taskbar.height,
        zIndex: Z_LAYERS.taskbar,
        background: 'var(--taskbar-bg)',
        color: 'var(--taskbar-fg)',
        backdropFilter: 'var(--glass-blur)',
      }}
    >
      <div
        className={`flex items-center gap-1.5 min-w-0 flex-1 ${
          isCentered ? 'justify-center' : 'justify-start'
        }`}
      >
        {windows.map((w) => {
          const isActive = w.id === activeId && !w.minimized;
          return (
            <button
              key={w.id}
              type="button"
              data-taskbar-win={w.id}
              onClick={() => {
                if (w.minimized) restore(w.id);
                else if (isActive) minimize(w.id);
                else focus(w.id);
              }}
              className="flex items-center gap-1.5 px-2.5 h-[76%] max-w-[180px] text-xs cursor-pointer truncate transition-all"
              style={{
                borderRadius: era === '11' ? '6px' : era === 'vista' || era === '7' ? '4px' : '2px',
                background: isActive ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)',
                border: isActive
                  ? '1px solid rgba(255,255,255,0.55)'
                  : '1px solid rgba(0,0,0,0.22)',
                fontWeight: isActive ? 600 : 400,
                color: 'var(--taskbar-fg)',
              }}
            >
              <BaselineIcon kind={APP_META[w.appId].icon} size={15} className="shrink-0" />
              <span className="truncate">{w.title}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 shrink-0 pl-2">
        <div
          data-testid="taskbar-clock"
          className="px-2 py-0.5 text-xs font-medium rounded-sm"
          style={{
            border: era === '95' ? '1px inset #808080' : 'none',
          }}
        >
          {timeText}
        </div>
        <button
          type="button"
          title="Show desktop"
          aria-label="Show desktop"
          onClick={minimizeAll}
          className="w-2.5 h-6 border-l border-white/35 bg-white/15 hover:bg-white/35 cursor-pointer"
        />
      </div>
    </div>
  );
};
