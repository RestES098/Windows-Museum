import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { EraIcon } from '../eras/icons';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const FloppyDriveModal: React.FC = () => {
  const open = useRealismStore((s) => s.floppyModalOpen);
  const setOpen = useRealismStore((s) => s.setFloppyModalOpen);
  const floppyInserted = useRealismStore((s) => s.floppyInserted);
  const setFloppyInserted = useRealismStore((s) => s.setFloppyInserted);
  const completeMission = useRealismStore((s) => s.completeMission);
  const pushNotification = useRealismStore((s) => s.pushNotification);

  const [readingReadme, setReadingReadme] = useState(false);
  const [spaceWarning, setSpaceWarning] = useState(false);

  if (!open) return null;

  const handleInsert = () => {
    try {
      soundEngine.playFloppyRattle();
    } catch {
      /* audio unavailable */
    }
    setFloppyInserted(true);
    completeMission('95-floppy');
    pushNotification('Drive A:\\ Mounted', '1.44 MB 3½ Floppy diskette read successfully.');
  };

  const handleCopyMp3Test = () => {
    try {
      soundEngine.playError();
    } catch {
      /* audio unavailable */
    }
    setSpaceWarning(true);
  };

  return (
    <div
      data-testid="floppy-drive-modal"
      className="fixed inset-0 bg-black/40 flex items-center justify-center p-4"
      style={{ zIndex: Z_LAYERS.flyout + 24 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-[410px] max-w-[94vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] text-xs select-none"
      >
        <div className="px-2.5 py-1 bg-[#000080] text-white font-bold flex items-center justify-between">
          <span>3½ Floppy (A:)</span>
          <button type="button" onClick={() => setOpen(false)} className="cursor-pointer font-bold">
            ×
          </button>
        </div>

        <div className="p-4 space-y-3">
          {!floppyInserted ? (
            <>
              <div className="flex items-start gap-3">
                <EraIcon kind="msg-warning" size={32} className="shrink-0" />
                <div className="space-y-1.5">
                  <div className="font-bold">A:\ is not accessible.</div>
                  <p className="leading-snug">
                    Please insert a 1.44 MB floppy disk into drive A:\ to continue.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleInsert}
                  className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer"
                >
                  Insert Virtual Floppy
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="bg-white border border-neutral-500 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-neutral-600 border-b pb-1">
                  <span>Volume: NOSTALGIA_98</span>
                  <span>1.38 MB free of 1.44 MB</span>
                </div>

                <button
                  type="button"
                  onClick={() => setReadingReadme((r) => !r)}
                  className="w-full text-left px-2 py-1.5 hover:bg-[#000080] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>README_1998.TXT</span>
                  <span className="text-[10px] opacity-80">4 KB</span>
                </button>

                {readingReadme && (
                  <pre className="p-2 bg-[#FFFFE1] border border-neutral-400 text-[10.5px] font-mono whitespace-pre-wrap select-text">
{`=== WELCOME TO 1998 ===
Remember carrying homework on a single
1.44 MB diskette hoping it wouldn't have
bad sectors when you got to class!
Free Tip: Type 'bsod' in MS-DOS Prompt.`}
                  </pre>
                )}

                {spaceWarning && (
                  <div className="p-2 bg-rose-100 border border-rose-500 text-rose-900 text-[11px]">
                    [!] Error Copying File: Not enough free space on 1.44 MB Floppy (A:\)! Need 4.20 MB for track.mp3.
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCopyMp3Test}
                  className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                >
                  Copy 4.2 MB MP3 to A:\
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFloppyInserted(false);
                      setReadingReadme(false);
                      setSpaceWarning(false);
                    }}
                    className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                  >
                    Eject
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
