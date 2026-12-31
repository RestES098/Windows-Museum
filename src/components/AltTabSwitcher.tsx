import React from 'react';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import { AltTabState } from '../kernel/hotkeys';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';

interface AltTabSwitcherProps {
  state: AltTabState;
}

export const AltTabSwitcher: React.FC<AltTabSwitcherProps> = ({ state }) => {
  const era = useSystem((s) => s.era);
  const windows = useWindowManager((s) => s.windows);
  if (!state.open || state.windowIds.length === 0) return null;

  const selectedId = state.windowIds[state.selectedIndex];
  const selectedWin = windows.find((w) => w.id === selectedId);
  const isModernCard = era === '8' || era === '10' || era === '11';
  const isAero = era === 'vista' || era === '7';

  return (
    <div
      data-testid="alt-tab-switcher"
      className="fixed inset-0 flex items-center justify-center pointer-events-none"
      style={{ zIndex: Z_LAYERS.altTab }}
    >
      {isModernCard ? (
        <div
          className="p-5 rounded-xl bg-slate-950/82 text-white border border-white/20 shadow-2xl backdrop-blur-xl flex flex-wrap items-center justify-center gap-4 max-w-[86vw]"
        >
          {state.windowIds.map((id, idx) => {
            const w = windows.find((win) => win.id === id);
            if (!w) return null;
            const active = idx === state.selectedIndex;
            return (
              <div
                key={id}
                className="w-44 rounded-lg overflow-hidden border transition-all"
                style={{
                  borderColor: active ? '#38BDF8' : 'rgba(255,255,255,0.18)',
                  background: active ? 'rgba(56, 189, 248, 0.16)' : 'rgba(255,255,255,0.06)',
                  boxShadow: active ? '0 0 18px rgba(56, 189, 248, 0.35)' : 'none',
                }}
              >
                <div className="px-2.5 py-1.5 bg-black/35 flex items-center gap-1.5 text-[11px] font-medium">
                  <EraIcon kind={APP_META[w.appId].icon} size={14} />
                  <span className="truncate">{w.title}</span>
                </div>
                <div className="h-24 flex items-center justify-center">
                  <EraIcon kind={APP_META[w.appId].icon} size={36} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="p-4 flex flex-col items-center gap-3 max-w-[82vw]"
          style={{
            background: isAero ? 'rgba(180, 215, 245, 0.72)' : 'var(--frame-bg)',
            color: 'var(--frame-fg)',
            border: 'var(--frame-border)',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow)',
            backdropFilter: isAero ? 'blur(16px)' : 'var(--glass-blur)',
          }}
        >
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {state.windowIds.map((id, idx) => {
              const w = windows.find((win) => win.id === id);
              if (!w) return null;
              const active = idx === state.selectedIndex;
              return (
                <div
                  key={id}
                  className="px-3 py-2 flex flex-col items-center gap-1 rounded"
                  style={{
                    border: active ? '2px solid var(--accent)' : '2px solid transparent',
                    background: active ? 'rgba(59,130,246,0.2)' : 'transparent',
                  }}
                >
                  <EraIcon kind={APP_META[w.appId].icon} size={32} />
                  {isAero && (
                    <span className="text-[10px] max-w-[88px] truncate font-medium">
                      {w.title}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="w-full text-center text-xs font-semibold px-3 py-1 border border-black/25 bg-white/75 text-black truncate max-w-[340px]">
            {selectedWin?.title ?? ''}
          </div>
        </div>
      )}
    </div>
  );
};
