import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { EraIcon } from '../eras/icons';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

export const DialUpModal: React.FC = () => {
  const dialUpOpen = useSystem((s) => s.dialUpOpen);
  const setDialUpOpen = useSystem((s) => s.setDialUpOpen);
  const [phase, setPhase] = useState<'ready' | 'dialing' | 'handshake' | 'connected'>('ready');

  // Also wire Browser's embedded 56k dial-up event to play procedural modem DTMF + carrier screech!
  useEffect(() => {
    const onBrowserDial = () => {
      soundEngine.playDialUp();
    };
    window.addEventListener('winsim:dialup-start', onBrowserDial);
    return () => window.removeEventListener('winsim:dialup-start', onBrowserDial);
  }, []);

  useEffect(() => {
    if (dialUpOpen) setPhase('ready');
  }, [dialUpOpen]);

  if (!dialUpOpen) return null;

  const startHandshake = () => {
    setPhase('dialing');
    soundEngine.playDialUp();
    window.setTimeout(() => setPhase('handshake'), 750);
    window.setTimeout(() => setPhase('connected'), 1750);
  };

  return (
    <div
      data-testid="hardware-dialup-modal"
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 select-none"
      style={{ zIndex: Z_LAYERS.shutDown }}
      onPointerDown={() => setDialUpOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-88 bg-[#C0C0C0] text-black border-2 border-white shadow-2xl p-3 text-xs space-y-3"
        style={{
          borderRightColor: '#404040',
          borderBottomColor: '#404040',
        }}
      >
        <div className="bg-[#000080] text-white font-bold px-2.5 py-1 flex items-center justify-between">
          <span>USRobotics 56K V.90 Faxmodem</span>
          <button
            type="button"
            onClick={() => setDialUpOpen(false)}
            className="w-4 h-4 bg-[#C0C0C0] text-black inline-flex items-center justify-center leading-none cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="flex items-start gap-3">
          <EraIcon kind="browser" size={34} />
          <div className="space-y-1 flex-1">
            <div className="font-bold">Dial-Up Networking — MSN Access</div>
            <div>Dialing: <span className="font-mono">1-800-555-1998</span></div>
            <div className="p-2 bg-white border border-[#808080] font-mono text-[11px] text-blue-950">
              {phase === 'ready' && 'ATZ OK — Ready to dial'}
              {phase === 'dialing' && 'ATDT 18005551998 (DTMF tones...)'}
              {phase === 'handshake' && 'V.90 Handshake (2100Hz carrier screech...)'}
              {phase === 'connected' && 'CONNECT 52666 / ARQ / V.90'}
            </div>
          </div>
        </div>

        {/* Simulated Modem LED Strip */}
        <div className="flex items-center justify-between px-2.5 py-1 bg-stone-900 text-[10px] font-mono text-stone-300">
          {['PWR', 'OH', 'RD', 'SD', 'CD'].map((led, idx) => {
            const lit =
              led === 'PWR' ||
              (phase !== 'ready' && idx <= 1) ||
              (phase === 'handshake' && idx <= 3) ||
              phase === 'connected';
            return (
              <span key={led} className="flex items-center gap-1">
                <span
                  className={`w-2 h-2 rounded-full ${
                    lit ? 'bg-red-500 shadow-[0_0_6px_#ef4444]' : 'bg-stone-700'
                  }`}
                />
                {led}
              </span>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 pt-1 border-t border-[#808080]">
          {phase !== 'connected' ? (
            <button
              type="button"
              data-testid="dialup-connect-btn"
              disabled={phase === 'dialing' || phase === 'handshake'}
              onClick={startHandshake}
              className="win-btn font-bold min-w-[78px]"
            >
              Dial Now
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setDialUpOpen(false)}
              className="win-btn font-bold min-w-[78px]"
            >
              Done
            </button>
          )}
          <button
            type="button"
            onClick={() => setDialUpOpen(false)}
            className="win-btn min-w-[72px]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
