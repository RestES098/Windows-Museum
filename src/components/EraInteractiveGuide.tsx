import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { ERA_GUIDES, GuideMission } from '../data/eraGuides';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { downloadNostalgiaPassportPng } from './nostalgiaCardExport';
import { useRealismStore } from './realismStore';

export const EraInteractiveGuide: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const setLang = useRealismStore((s) => s.setLang);
  const guideOpen = useRealismStore((s) => s.guideOpen);
  const setGuideOpen = useRealismStore((s) => s.setGuideOpen);
  const completedMissions = useRealismStore((s) => s.completedMissions);
  const completeMission = useRealismStore((s) => s.completeMission);
  const unlockedAchievements = useRealismStore((s) => s.unlockedAchievements);
  const triggerSpotlight = useRealismStore((s) => s.triggerSpotlight);
  const spotlightId = useRealismStore((s) => s.spotlightId);
  const lockOpen = useRealismStore((s) => s.lockOpen);
  const screensaverOpen = useRealismStore((s) => s.screensaverOpen);
  const floppyInserted = useRealismStore((s) => s.floppyInserted);
  const searchCompanionOpen = useRealismStore((s) => s.searchCompanionOpen);

  const [spotlightRect, setSpotlightRect] = useState<DOMRect | null>(null);
  const [minimized, setMinimized] = useState(false);

  const spec = ERA_GUIDES[era];
  const isFa = lang === 'fa';

  // Auto-complete missions based on achievements & live OS events
  useEffect(() => {
    for (const m of spec.missions) {
      if (m.achievementId && unlockedAchievements.includes(m.achievementId)) {
        completeMission(m.id);
      }
    }
    if (lockOpen && (era === '1.0' || era === '7' || era === '8' || era === '10' || era === '11' || era === 'xp')) {
      const idMap: Record<string, string> = {
        '1.0': '1-lock',
        xp: 'xp-lock',
        '7': '7-lock',
        '8': '8-lock',
        '10': '10-lock',
        '11': '11-hello',
      };
      if (idMap[era]) completeMission(idMap[era]);
    }
    if (screensaverOpen && (era === '3.1' || era === '7')) {
      completeMission(era === '3.1' ? '31-pipes' : '7-bubbles');
    }
    if (floppyInserted && era === '95') {
      completeMission('95-floppy');
    }
    if (searchCompanionOpen && era === 'xp') {
      completeMission('xp-rover');
    }
  }, [
    spec.missions,
    unlockedAchievements,
    lockOpen,
    screensaverOpen,
    floppyInserted,
    searchCompanionOpen,
    era,
    completeMission,
  ]);

  // Track spotlight target DOM bounding rect with clean fallbacks
  useEffect(() => {
    if (!spotlightId) {
      setSpotlightRect(null);
      return;
    }
    const updateRect = () => {
      let el = document.querySelector(`[data-spotlight-id="${spotlightId}"]`);
      if (!el && spotlightId === 'start-btn') {
        el =
          document.querySelector('[data-testid="start-button"]') ||
          document.querySelector('button[title="Start"]') ||
          document.querySelector('[data-testid="chrono-dock"]');
      }
      if (!el) {
        el = document.querySelector('[data-testid="chrono-dock"]');
      }
      if (el) {
        setSpotlightRect(el.getBoundingClientRect());
      } else {
        setSpotlightRect(null);
      }
    };
    updateRect();
    const id = window.setInterval(updateRect, 200);
    return () => window.clearInterval(id);
  }, [spotlightId]);

  const handleShowMe = (mission: GuideMission) => {
    triggerSpotlight(mission.spotlightId);
    const store = useRealismStore.getState();
    const sys = useSystem.getState();
    const wm = useWindowManager.getState();

    switch (mission.action) {
      case 'bios':
        store.setBiosOpen(true);
        setMinimized(true);
        break;
      case 'browser':
        wm.open('browser');
        setMinimized(true);
        break;
      case 'setup':
        store.setSetupWizardTarget(era);
        setMinimized(true);
        break;
      case 'lock':
        store.setLockOpen(true);
        setMinimized(true);
        break;
      case 'degauss':
        sys.triggerDegauss();
        break;
      case 'explorer':
        wm.open('explorer', { folderId: VFS_IDS.computer });
        completeMission(mission.id);
        setMinimized(true);
        break;
      case 'screensaver':
        if (era === '3.1' || era === '95') store.setScreensaverMode('pipes');
        store.openScreensaver();
        completeMission(mission.id);
        break;
      case 'minesweeper':
        wm.open('minesweeper');
        setMinimized(true);
        break;
      case 'floppy':
        try {
          soundEngine.playFloppyRattle();
        } catch {
          /* ignore */
        }
        store.setFloppyModalOpen(true);
        setMinimized(true);
        break;
      case 'defrag':
        wm.open('defrag');
        setMinimized(true);
        break;
      case 'yahoo':
        wm.open('yahoo');
        setMinimized(true);
        break;
      case 'cdburner':
        wm.open('cdburner');
        setMinimized(true);
        break;
      case 'archive':
        store.setArchiveTrialOpen(true);
        setMinimized(true);
        break;
      case 'shutdown':
        sys.setShutDownOpen(true);
        setMinimized(true);
        break;
      case 'personalize':
        store.setPersonalizeOpen(true);
        completeMission(mission.id);
        setMinimized(true);
        break;
      case 'rover':
        if (era === 'xp') {
          wm.open('explorer', { folderId: VFS_IDS.computer });
        } else {
          store.setSearchCompanionOpen(true);
        }
        completeMission(mission.id);
        setMinimized(true);
        break;
      case 'winamp':
        wm.open('winamp');
        completeMission(mission.id);
        setMinimized(true);
        break;
      case 'flip3d':
        sys.setFlip3DOpen(true);
        completeMission(mission.id);
        break;
      case 'aero-peek':
        sys.setAeroPeek('desktop');
        completeMission(mission.id);
        window.setTimeout(() => {
          if (useSystem.getState().aeroPeek === 'desktop') {
            useSystem.getState().setAeroPeek(null);
          }
        }, 2500);
        break;
      case 'gadgets':
        store.setGadgetsVisible(true);
        completeMission(mission.id);
        break;
      case 'sticky-keys':
        try {
          soundEngine.playStickyKeysChirp();
        } catch {
          /* ignore */
        }
        store.setStickyKeysOpen(true);
        store.unlockAchievement('sticky-fingers');
        completeMission(mission.id);
        break;
      case 'taskmgr':
        store.setTaskMgrOpen(true);
        completeMission(mission.id);
        setMinimized(true);
        break;
    }
  };

  const completedCount = spec.missions.filter((m) => completedMissions.includes(m.id)).length;
  const totalCount = spec.missions.length;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';

  return (
    <>
      {/* Global High-Z Neon Spotlight Ping Ring */}
      {spotlightRect && (
        <div
          data-testid="guide-spotlight-ring"
          className="fixed pointer-events-none rounded-xl border-2 border-amber-400 shadow-[0_0_26px_rgba(251,191,36,0.95)] animate-pulse"
          style={{
            zIndex: 12080,
            left: Math.max(4, spotlightRect.left - 5),
            top: Math.max(4, spotlightRect.top - 5),
            width: spotlightRect.width + 10,
            height: spotlightRect.height + 10,
          }}
        >
          <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-bold text-[10.5px] whitespace-nowrap shadow-lg">
            {isFa ? 'اینجاست!' : 'Here!'}
          </span>
        </div>
      )}

      {/* Companion Guide Card */}
      {guideOpen && (
        <aside
          data-testid="era-interactive-guide"
          data-std-cursor="true"
          dir={isFa ? 'rtl' : 'ltr'}
          className={`fixed bottom-12 right-3 sm:right-5 w-[335px] sm:w-[375px] max-w-[92vw] shadow-2xl overflow-hidden text-xs select-none transition-all ${
            isClassic
              ? 'bg-[#FFFFE1] text-black border-2 border-white shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
              : isXP
                ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-xl'
                : isAero
                  ? 'bg-slate-900/85 text-white border border-sky-300/60 rounded-2xl backdrop-blur-2xl'
                  : 'bg-slate-950/92 text-slate-100 border border-white/20 rounded-2xl backdrop-blur-xl'
          }`}
          style={{
            zIndex: Z_LAYERS.flyout + 8,
            fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'Tahoma, Segoe UI, system-ui, sans-serif',
          }}
        >
          {/* Header with Language Toggle */}
          <div
            className="px-3 py-2 flex items-center justify-between gap-2 font-bold"
            style={{
              background: isClassic
                ? '#000080'
                : isXP
                  ? 'linear-gradient(180deg, #0058EE, #0046C7)'
                  : isAero
                    ? 'linear-gradient(90deg, rgba(30,136,229,0.8), rgba(13,148,136,0.8))'
                    : 'rgba(255,255,255,0.08)',
              color: '#FFFFFF',
            }}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{isXP ? <><circle cx="8" cy="8" r="5.5" /><path d="M6 6.8h.01M10 6.8h.01M5.6 10a3.2 3.2 0 0 0 4.8 0" /></> : isClassic ? <><circle cx="8" cy="7" r="3.5" /><path d="M6.5 11.5h3M7 13.5h2" /></> : <><path d="M3 3.5h5a2 2 0 0 1 2 2v7a1.5 1.5 0 0 0-1.5-1.5H3V3.5Z" /><path d="M13 3.5H8a2 2 0 0 0-2 2v7A1.5 1.5 0 0 1 7.5 11H13V3.5Z" /></>}</svg>
              <span className="truncate text-[11.5px]">
                {isFa ? spec.personaTitle.fa : spec.personaTitle.en}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0" dir="ltr">
              <button
                type="button"
                onClick={() => setLang(isFa ? 'en' : 'fa')}
                className="px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[9.5px] font-semibold cursor-pointer"
                title="Switch Language / تغییر زبان"
              >
                {isFa ? 'EN' : 'فارسی'}
              </button>
              <span className="px-1.5 py-0.5 rounded bg-black/25 text-[10px]">
                {completedCount}/{totalCount}
              </span>
              <button
                type="button"
                onClick={() => setMinimized((m) => !m)}
                className="w-5 h-5 rounded bg-white/15 hover:bg-white/25 cursor-pointer flex items-center justify-center"
                title={minimized ? (isFa ? 'باز کردن' : 'Expand') : isFa ? 'جمع کردن' : 'Minimize'}
              >
                {minimized ? '+' : '−'}
              </button>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="w-5 h-5 rounded bg-rose-500/85 hover:bg-rose-500 cursor-pointer flex items-center justify-center"
              >
                ×
              </button>
            </div>
          </div>

          {!minimized && (
            <div className="p-3 space-y-2.5 max-h-[60vh] overflow-y-auto">
              <div className="text-[11px] font-semibold opacity-85">
                {isFa ? 'یادت میاد این امکانات وجود داشت؟' : 'Remember when this existed?'}
              </div>

              <div className="space-y-1.5">
                {spec.missions.map((m) => {
                  const done = completedMissions.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className={`p-2 rounded-lg border transition-colors ${
                        done
                          ? isClassic || isXP
                            ? 'bg-emerald-100 border-emerald-500/60'
                            : 'bg-emerald-500/15 border-emerald-400/45'
                          : isClassic || isXP
                            ? 'bg-white/90 border-neutral-300'
                            : 'bg-white/[0.05] border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-1.5 min-w-0">
                          <span className="mt-0.5 inline-flex items-center shrink-0" aria-hidden="true">{done ? <svg width="13" height="13" viewBox="0 0 16 16" fill="#10B981"><rect x="2" y="2" width="12" height="12" rx="2.5" /><path d="M4.6 8.2L7 10.6 11.6 5.4" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg> : <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.6"><rect x="2.5" y="2.5" width="11" height="11" rx="2" /></svg>}</span>
                          <div className="min-w-0">
                            <div className={`font-semibold text-[11.5px] ${done ? 'line-through opacity-75' : ''}`}>
                              {isFa ? m.title.fa : m.title.en}
                            </div>
                            <div className="text-[10.5px] opacity-80 leading-snug mt-0.5">
                              {isFa ? m.desc.fa : m.desc.en}
                            </div>
                          </div>
                        </div>
                        {done ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold shrink-0">
                            {isFa ? 'انجام شد' : 'Done'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleShowMe(m)}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 cursor-pointer ${
                              isClassic || isXP
                                ? 'bg-[#0054E3] text-white hover:brightness-110'
                                : 'bg-sky-500/25 hover:bg-sky-500/40 text-sky-200 border border-sky-400/40'
                            }`}
                          >
                            {isFa ? 'نشانم بده' : 'Show Me'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Then vs. Now Fact Strip */}
              <div
                className={`p-2.5 rounded-lg border text-[10.5px] leading-relaxed ${
                  isClassic || isXP
                    ? 'bg-amber-50 border-amber-400/60 text-amber-950'
                    : 'bg-sky-500/10 border-sky-400/30 text-sky-100'
                }`}
              >
                {isFa ? spec.thenVsNow.fa : spec.thenVsNow.en}
              </div>

              {/* Footer PNG Card Export */}
              <div className="pt-1 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={downloadNostalgiaPassportPng}
                  className={`flex-1 py-1.5 px-2.5 rounded-lg font-semibold text-[11px] cursor-pointer ${
                    isClassic || isXP
                      ? 'bg-[#D6DFF7] hover:bg-[#C3D2F5] text-[#003399] border border-[#7BA2E7]'
                      : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40'
                  }`}
                >
                  {isFa ? 'دانلود کارت پاسپورت (PNG)' : 'Download Nostalgia Card (PNG)'}
                </button>
              </div>
            </div>
          )}
        </aside>
      )}
    </>
  );
};
