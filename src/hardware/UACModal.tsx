import React, { useEffect } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';

export const UACModal: React.FC = () => {
  const era = useSystem((s) => s.era);
  const uacRequest = useSystem((s) => s.uacRequest);
  const setUACRequest = useSystem((s) => s.setUACRequest);

  const isOwnedBySecureDesktop = era === 'vista' || era === '7';

  useEffect(() => {
    if (uacRequest && !isOwnedBySecureDesktop) {
      soundEngine.playUAC();
    }
  }, [uacRequest, isOwnedBySecureDesktop]);

  if (!uacRequest || isOwnedBySecureDesktop) return null;

  const meta = APP_META[uacRequest.appId];

  const handleAllow = () => {
    const req = uacRequest;
    setUACRequest(null);
    useWindowManager.getState().open(req.appId, { ...req.props, uacApproved: true });
  };

  const handleCancel = () => {
    setUACRequest(null);
  };

  return (
    <div
      data-testid="uac-modal"
      className="fixed inset-0 bg-black/70 backdrop-blur-[1.5px] flex items-center justify-center p-4 select-none"
      style={{ zIndex: Z_LAYERS.uac }}
      onPointerDown={handleCancel}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-[430px] max-w-[94vw] rounded-lg overflow-hidden shadow-2xl border border-white/50 bg-white text-slate-900 text-xs"
      >
        {/* Vista / 7 Gold Security Header Banner */}
        <div
          className="px-4 py-3 flex items-center justify-between text-slate-950 border-b border-amber-500"
          style={{
            background: 'linear-gradient(90deg, #F59E0B 0%, #FDE047 65%, #FEF08A 100%)',
          }}
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
              User Account Control
            </div>
            <div className="text-sm font-bold mt-0.5">
              A program needs your permission to continue
            </div>
          </div>

          {/* Vista 4-Quadrant Security Shield SVG */}
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
            <path
              d="M16 3 L27 7 V15 C27 22.5 22 27.5 16 29.5 C10 27.5 5 22.5 5 15 V7 Z"
              fill="#1E3A8A"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <path d="M16 4.5 V15.5 H6.5 V8 Z" fill="#3B82F6" />
            <path d="M16 15.5 H25.5 C25 21 21 25.5 16 27.8 Z" fill="#FACC15" />
          </svg>
        </div>

        {/* Program Details */}
        <div className="p-4 space-y-3 bg-slate-50">
          <div className="text-slate-700">
            If you started this program, continue.
          </div>

          <div className="flex items-center gap-3 p-3 rounded border border-slate-300 bg-white">
            <EraIcon kind={meta.icon} size={32} />
            <div>
              <div className="font-bold text-sm">{meta.title('vista')}</div>
              <div className="text-slate-500 font-mono text-[11px]">
                C:\Windows\System32\{uacRequest.appId}.exe · Microsoft Windows Publisher
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 leading-snug">
            User Account Control helps stop unauthorized changes to your computer.
          </div>
        </div>

        {/* Allow / Cancel Footer */}
        <div className="px-4 py-2.5 bg-slate-100 border-t border-slate-300 flex items-center justify-end gap-2">
          <button
            type="button"
            data-testid="uac-allow-btn"
            autoFocus
            onClick={handleAllow}
            className="px-4 py-1.5 rounded border border-sky-700 bg-gradient-to-b from-sky-50 to-sky-200 hover:brightness-95 font-bold text-slate-900 cursor-pointer"
          >
            Allow
          </button>
          <button
            type="button"
            data-testid="uac-cancel-btn"
            onClick={handleCancel}
            className="px-4 py-1.5 rounded border border-slate-400 bg-white hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
