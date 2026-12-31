import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const RetroArchiveTrialDialog: React.FC = () => {
  const open = useRealismStore((s) => s.archiveTrialOpen);
  const setOpen = useRealismStore((s) => s.setArchiveTrialOpen);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);
  const pushNotification = useRealismStore((s) => s.pushNotification);

  const [trialPopupVisible, setTrialPopupVisible] = useState(true);

  if (!open) return null;

  const dismissTrial = () => {
    setTrialPopupVisible(false);
    unlockAchievement('forever-trial');
  };

  const handleCloseAll = () => {
    setTrialPopupVisible(true);
    setOpen(false);
  };

  return (
    <div
      data-testid="retro-archive-trial"
      className="fixed inset-0 bg-black/35 flex items-center justify-center p-4"
      style={{ zIndex: Z_LAYERS.flyout + 26 }}
      onPointerDown={handleCloseAll}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-[490px] max-w-[95vw] bg-[#C0C0C0] text-black border-2 border-white border-r-[#404040] border-b-[#404040] shadow-[5px_5px_0_rgba(0,0,0,0.45)] text-xs select-none relative"
      >
        <div className="px-2.5 py-1 bg-[#000080] text-white font-bold flex items-center justify-between">
          <span>Project_Backup_Final_v9.rar — RetroArchiver (Evaluation Copy)</span>
          <button type="button" onClick={handleCloseAll} className="cursor-pointer font-bold">×</button>
        </div>

        <div className="p-2 bg-white m-2 border border-neutral-500 space-y-1 min-h-[150px]">
          <div className="grid grid-cols-3 font-bold bg-[#DFDFDF] px-2 py-1 border-b border-neutral-400">
            <span>Name</span>
            <span>Size</span>
            <span>Packed</span>
          </div>
          {[
            ['Thesis_Draft_REALLY_FINAL.doc', '2,410 KB', '1,120 KB'],
            ['Presentation_Slides_v12.ppt', '5,820 KB', '4,010 KB'],
            ['keygen_music_chiptune.xm', '48 KB', '29 KB'],
            ['README_READ_FIRST.txt', '2 KB', '1 KB'],
          ].map(([n, s, p]) => (
            <div key={n} className="grid grid-cols-3 px-2 py-1 hover:bg-[#000080] hover:text-white cursor-default">
              <span className="truncate">{n}</span>
              <span>{s}</span>
              <span>{p}</span>
            </div>
          ))}
        </div>

        {/* Iconic Perpetual 40-Day Evaluation Reminder Popup */}
        {trialPopupVisible && (
          <div className="mx-3 mb-3 p-3 bg-[#FFFDF2] border-2 border-[#000080] shadow-lg space-y-2.5">
            <div className="flex items-start gap-2.5">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="4" rx="1" /><rect x="4" y="10" width="16" height="4" rx="1" /><rect x="4" y="16" width="16" height="4" rx="1" /></svg>
              <div className="space-y-1">
                <div className="font-bold text-[#000080]">Please Note: 40-Day Evaluation Expired</div>
                <p className="leading-snug text-neutral-800">
                  Your 40-day free trial expired <b>21 years ago</b>! Archiver is not free software. Would you like to buy a license today, or just click <b>Close</b> and keep using it like everyone else since 2001?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    soundEngine.playDing();
                  } catch {
                    /* ignore */
                  }
                  pushNotification('License Server (1999)', 'Nobody has ever clicked Buy Online — enjoy free forever!');
                  dismissTrial();
                }}
                className="px-3 py-1 bg-[#C0C0C0] border-2 border-white border-r-[#404040] border-b-[#404040] cursor-pointer"
              >
                Buy Online
              </button>
              <button
                type="button"
                onClick={dismissTrial}
                className="px-4 py-1 bg-[#C0C0C0] border-2 border-white border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
