import React from 'react';
import { soundEngine } from '../audio/soundEngine';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';

interface TaskbarVolumeFlyoutProps {
  onClose: () => void;
  bottomOffset?: number;
}

export const TaskbarVolumeFlyout: React.FC<TaskbarVolumeFlyoutProps> = ({
  onClose,
  bottomOffset,
}) => {
  const era = useSystem((s) => s.era);
  const [volume, setVolume] = useSimSetting<number>('SoundVolume', 70);
  const [muted, setMuted] = useSimSetting<number>('Muted', 0);

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isModern = era === '8' || era === '10' || era === '11';
  const vertical = !isModern;

  const resolvedBottom = bottomOffset ?? Math.max(34, ERA_CONFIG[era].taskbar.height + 6);

  const playFeedback = () => {
    try {
      soundEngine.syncVolume();
      soundEngine.playDing();
    } catch {
      /* audio unavailable */
    }
  };

  const containerClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[3px_3px_0_rgba(0,0,0,0.4)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-md shadow-xl'
      : isAero
        ? 'bg-slate-900/82 text-white border border-white/60 rounded-lg shadow-[0_12px_30px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl'
        : era === '11'
          ? 'bg-slate-900/88 text-slate-100 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-2xl'
          : 'bg-neutral-900/95 text-white border border-white/20 shadow-2xl';

  return (
    <div
      data-testid="tray-volume-popover"
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed right-3 p-3 text-xs flex flex-col gap-2.5 select-none ${containerClass} ${
        vertical ? 'w-36 items-center' : 'w-56'
      }`}
      style={{
        bottom: resolvedBottom,
        zIndex: 9660,
      }}
    >
      <div className="w-full flex items-center justify-between font-semibold">
        <span>Volume</span>
        <span className="tabular-nums">{muted === 1 ? 'Muted' : `${volume}%`}</span>
      </div>

      {vertical ? (
        <div className="h-28 flex items-center justify-center py-1">
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => {
              setVolume(Number(e.target.value));
              if (muted === 1) setMuted(0);
            }}
            onPointerUp={playFeedback}
            onKeyUp={playFeedback}
            className="w-24 cursor-pointer accent-sky-600 -rotate-90"
            aria-label="Master Volume"
          />
        </div>
      ) : (
        <input
          type="range"
          min={0}
          max={100}
          value={volume}
          onChange={(e) => {
            setVolume(Number(e.target.value));
            if (muted === 1) setMuted(0);
          }}
          onPointerUp={playFeedback}
          onKeyUp={playFeedback}
          className="w-full cursor-pointer accent-sky-500"
          aria-label="Master Volume"
        />
      )}

      <div className="w-full flex items-center justify-between pt-1.5 border-t border-current/15">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={muted === 1}
            onChange={(e) => setMuted(e.target.checked ? 1 : 0)}
          />
          <span>Mute</span>
        </label>
        <button
          type="button"
          onClick={onClose}
          className="px-2 py-0.5 rounded bg-black/15 hover:bg-black/25 cursor-pointer text-[11px]"
        >
          OK
        </button>
      </div>
    </div>
  );
};
