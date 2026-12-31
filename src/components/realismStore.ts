import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { soundEngine } from '../audio/soundEngine';
import type { EraId } from '../kernel/types';

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: 'time-traveler', title: 'Time Traveler', desc: 'Boot into at least 3 different Windows eras', icon: '[TIME]' },
  { id: 'buzz-master', title: 'BUZZ!!! Master', desc: 'Send a BUZZ!!! in classic Yahoo! Messenger', icon: '[BUZZ]' },
  { id: 'glitch-artist', title: 'Glitch Artist', desc: 'Paint the desktop with the Not Responding freeze trail', icon: '[WIN]' },
  { id: 'defrag-zen', title: 'Defrag Zen', desc: 'Run the classic Disk Defragmenter', icon: '[DSK]' },
  { id: 'bios-hacker', title: 'BIOS Hacker', desc: 'Enter the blue/yellow CMOS BIOS Setup Utility', icon: '[BIOS]' },
  { id: 'os-installer', title: 'OS Installer', desc: 'Launch an era-specific Windows Setup Wizard', icon: '[ISO]' },
  { id: 'safe-turn-off', title: 'Safe to Turn Off', desc: 'See the legendary orange Win 98 shutdown screen', icon: '[PWR]' },
  { id: 'sticky-fingers', title: 'Sticky Fingers', desc: 'Trigger the 5x Shift Sticky Keys 3-tone beep', icon: '[KEY]' },
  { id: 'aero-acrobat', title: 'Aero Acrobat', desc: 'Trigger Vista/7 Aero Peek or Aero Shake', icon: '[AERO]' },
  { id: 'theme-nostalgist', title: 'Theme Nostalgist', desc: 'Switch XP to Olive Green/Silver or customize Aero Glass tint', icon: '[ART]' },
  { id: 'crt-purist', title: 'CRT Purist', desc: 'Press DEGAUSS or survive a bsod in Terminal', icon: '[CRT]' },
  { id: 'file-historian', title: 'File Historian', desc: 'Search a file with Rover, run winver, or simulate File Copy', icon: '[VFS]' },
  { id: 'forever-trial', title: 'Forever 40-Day Trial', desc: 'Dismiss the perpetual 40-day archive evaluation reminder', icon: '[ZIP]' },
  { id: 'mixtape-burner', title: 'Mixtape CD Burner', desc: 'Burn a nostalgic mixtape disc in CD Burning ROM', icon: '[CD]' },
  { id: 'minesweeper-tactician', title: 'Minesweeper Tactician', desc: 'Flag a mine or sweep the board in classic Minesweeper', icon: '[MINE]' },
  { id: 'web-time-traveler', title: 'Web Time Traveler', desc: 'Browse retro websites in the 9-Era Web Time Machine', icon: '[WEB]' },
];

export type Win95Scheme = 'standard' | 'rainy' | 'high-contrast';
export type ScreensaverMode =
  | 'pipes'
  | 'starfield'
  | 'mystify'
  | 'maze3d'
  | 'bubbles'
  | 'ribbons'
  | 'text3d'
  | 'flowerbox';
export type BiosClockOption = '350 MHz' | '667 MHz' | '4.2 GHz';
export type BiosBootSpeed = 'Authentic' | 'Fast';
export type SimLanguage = 'en' | 'fa';

interface RealismStore {
  // Persisted preferences
  screensaverMode: ScreensaverMode;
  win95Scheme: Win95Scheme;
  aeroGlassTint: string;
  aeroGlassAlpha: number;
  accentColor: string;
  gadgetsVisible: boolean;
  stickyNoteText: string;
  runHistory: string[];
  unlockedAchievements: string[];
  visitedEras: EraId[];
  hwAcousticsEnabled: boolean;
  biosCpuClock: BiosClockOption;
  biosBootSpeed: BiosBootSpeed;
  biosDefaultEra: EraId;
  lang: SimLanguage;
  bezelEnabled: boolean;
  userName: string;
  userAvatarId: string;
  completedMissions: string[];
  floppyInserted: boolean;
  usbInserted: boolean;
  pointerTrailsEnabled: boolean;
  pointerTrailLength: number;
  ctrlSonarEnabled: boolean;

  // Ephemeral UI states
  introOpen: boolean;
  guideOpen: boolean;
  spotlightId: string | null;
  profileOpen: boolean;
  archiveTrialOpen: boolean;
  floppyModalOpen: boolean;
  screensaverOpen: boolean;
  screensaverOpenedAt: number;
  clockFlyoutOpen: boolean;
  runOpen: boolean;
  winverOpen: boolean;
  personalizeOpen: boolean;
  taskMgrOpen: boolean;
  switcherOpen: boolean;
  switcherIds: string[];
  switcherIndex: number;
  lockOpen: boolean;
  stickyKeysOpen: boolean;
  clippyOpen: boolean;
  widgetsOpen: boolean;
  actionCenterOpen: boolean;
  recycleConfirmOpen: boolean;
  recycleBinOpen: boolean;
  dxdiagOpen: boolean;
  illegalOpOpen: boolean;
  shellRestarting: boolean;
  shortcutsOpen: boolean;
  mousePropsOpen: boolean;
  systemPropsOpen: boolean;
  freezeGlitchOpen: boolean;
  fileCopyOpen: boolean;
  setupWizardTarget: EraId | null;
  biosOpen: boolean;
  searchCompanionOpen: boolean;
  achievementsOpen: boolean;
  timelapseActive: boolean;
  achievementToast: AchievementDef | null;
  notifications: NotificationItem[];
  activeBanner: NotificationItem | null;

  // Actions
  setScreensaverMode: (mode: ScreensaverMode) => void;
  setWin95Scheme: (scheme: Win95Scheme) => void;
  setAeroGlassTint: (tint: string) => void;
  setAeroGlassAlpha: (alpha: number) => void;
  setAccentColor: (color: string) => void;
  setGadgetsVisible: (visible: boolean) => void;
  setStickyNoteText: (text: string) => void;
  addRunHistory: (cmd: string) => void;
  setHwAcousticsEnabled: (enabled: boolean) => void;
  setBiosCpuClock: (clock: BiosClockOption) => void;
  setBiosBootSpeed: (speed: BiosBootSpeed) => void;
  setBiosDefaultEra: (era: EraId) => void;
  setLang: (lang: SimLanguage) => void;
  setBezelEnabled: (enabled: boolean) => void;
  setUserName: (name: string) => void;
  setUserAvatarId: (avatarId: string) => void;
  setFloppyInserted: (inserted: boolean) => void;
  setUsbInserted: (inserted: boolean) => void;
  setPointerTrailsEnabled: (enabled: boolean) => void;
  setPointerTrailLength: (length: number) => void;
  setCtrlSonarEnabled: (enabled: boolean) => void;
  completeMission: (missionId: string) => void;

  setIntroOpen: (open: boolean) => void;
  replayIntro: () => void;
  setGuideOpen: (open: boolean) => void;
  triggerSpotlight: (id: string) => void;
  setProfileOpen: (open: boolean) => void;
  setArchiveTrialOpen: (open: boolean) => void;
  setFloppyModalOpen: (open: boolean) => void;

  unlockAchievement: (id: string) => void;
  recordVisitedEra: (era: EraId) => void;
  dismissAchievementToast: () => void;

  openScreensaver: () => void;
  closeScreensaver: () => void;
  setClockFlyoutOpen: (open: boolean) => void;
  setRunOpen: (open: boolean) => void;
  setWinverOpen: (open: boolean) => void;
  setPersonalizeOpen: (open: boolean) => void;
  setTaskMgrOpen: (open: boolean) => void;
  setSwitcher: (state: { open: boolean; ids?: string[]; index?: number }) => void;
  setLockOpen: (open: boolean) => void;
  setStickyKeysOpen: (open: boolean) => void;
  setClippyOpen: (open: boolean) => void;
  setWidgetsOpen: (open: boolean) => void;
  setActionCenterOpen: (open: boolean) => void;
  setRecycleConfirmOpen: (open: boolean) => void;
  setRecycleBinOpen: (open: boolean) => void;
  setDxdiagOpen: (open: boolean) => void;
  setIllegalOpOpen: (open: boolean) => void;
  setShellRestarting: (restarting: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setMousePropsOpen: (open: boolean) => void;
  setSystemPropsOpen: (open: boolean) => void;
  setFreezeGlitchOpen: (open: boolean) => void;
  setFileCopyOpen: (open: boolean) => void;
  setSetupWizardTarget: (target: EraId | null) => void;
  setBiosOpen: (open: boolean) => void;
  setSearchCompanionOpen: (open: boolean) => void;
  setAchievementsOpen: (open: boolean) => void;
  setTimelapseActive: (active: boolean) => void;
  pushNotification: (title: string, body: string) => void;
  dismissBanner: () => void;
  clearNotifications: () => void;
}

let bannerTimer: number | null = null;
let achTimer: number | null = null;
let spotlightTimer: number | null = null;

const LANG_STORAGE_KEY = 'win_sim_lang_v2';
function loadInitialLang(): SimLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'fa') return saved;
  } catch {
    /* storage unavailable */
  }
  return 'fa';
}

export const useRealismStore = create<RealismStore>()(
  persist(
    (set, get) => ({
      screensaverMode: 'pipes',
      win95Scheme: 'standard',
      aeroGlassTint: '#1E88E5',
      aeroGlassAlpha: 0.78,
      accentColor: '#0078D4',
      gadgetsVisible: true,
      stickyNoteText: 'Welcome to Windows 7!\nTry Aero Shake, Peek, or Alt+R -> winver.',
      runHistory: ['winver', 'taskmgr', 'yahoo', 'defrag', 'control', 'screensaver'],
      unlockedAchievements: [],
      visitedEras: ['95'],
      hwAcousticsEnabled: false,
      biosCpuClock: '350 MHz',
      biosBootSpeed: 'Authentic',
      biosDefaultEra: '95',
      lang: loadInitialLang(),
      bezelEnabled: true,
      userName: 'Time Traveler',
      userAvatarId: 'knight',
      completedMissions: [],
      floppyInserted: false,
      usbInserted: true,
      pointerTrailsEnabled: false,
      pointerTrailLength: 5,
      ctrlSonarEnabled: true,

      introOpen: false,
      guideOpen: false,
      spotlightId: null,
      profileOpen: false,
      archiveTrialOpen: false,
      floppyModalOpen: false,
      screensaverOpen: false,
      screensaverOpenedAt: 0,
      clockFlyoutOpen: false,
      runOpen: false,
      winverOpen: false,
      personalizeOpen: false,
      taskMgrOpen: false,
      switcherOpen: false,
      switcherIds: [],
      switcherIndex: 0,
      lockOpen: false,
      stickyKeysOpen: false,
      clippyOpen: false,
      widgetsOpen: false,
      actionCenterOpen: false,
      recycleConfirmOpen: false,
      recycleBinOpen: false,
      dxdiagOpen: false,
      illegalOpOpen: false,
      shellRestarting: false,
      shortcutsOpen: false,
      mousePropsOpen: false,
      systemPropsOpen: false,
      freezeGlitchOpen: false,
      fileCopyOpen: false,
      setupWizardTarget: null,
      biosOpen: false,
      searchCompanionOpen: false,
      achievementsOpen: false,
      timelapseActive: false,
      achievementToast: null,
      notifications: [
        {
          id: 'welcome-tip',
          title: 'Temporal Hypervisor Ready',
          body: 'Press Alt+R for Run, Alt+T for Task Manager, or DEL during boot for BIOS.',
          time: 'Just now',
        },
      ],
      activeBanner: null,

      setScreensaverMode: (screensaverMode) => set({ screensaverMode }),
      setWin95Scheme: (win95Scheme) => set({ win95Scheme }),
      setAeroGlassTint: (aeroGlassTint) => set({ aeroGlassTint }),
      setAeroGlassAlpha: (aeroGlassAlpha) => set({ aeroGlassAlpha }),
      setAccentColor: (accentColor) => set({ accentColor }),
      setGadgetsVisible: (gadgetsVisible) => set({ gadgetsVisible }),
      setStickyNoteText: (stickyNoteText) => set({ stickyNoteText }),
      addRunHistory: (cmd) => {
        const clean = cmd.trim();
        if (!clean) return;
        const prev = get().runHistory.filter((c) => c.toLowerCase() !== clean.toLowerCase());
        set({ runHistory: [clean, ...prev].slice(0, 12) });
      },
      setHwAcousticsEnabled: (hwAcousticsEnabled) => set({ hwAcousticsEnabled }),
      setBiosCpuClock: (biosCpuClock) => set({ biosCpuClock }),
      setBiosBootSpeed: (biosBootSpeed) => set({ biosBootSpeed }),
      setBiosDefaultEra: (biosDefaultEra) => set({ biosDefaultEra }),
      setLang: (lang) => {
        try {
          localStorage.setItem(LANG_STORAGE_KEY, lang);
        } catch {
          /* storage unavailable */
        }
        set({ lang });
      },
      setBezelEnabled: (bezelEnabled) => set({ bezelEnabled }),
      setUserName: (userName) => set({ userName: userName.trim() || 'Time Traveler' }),
      setUserAvatarId: (userAvatarId) => set({ userAvatarId }),
      setFloppyInserted: (floppyInserted) => set({ floppyInserted }),
      setUsbInserted: (usbInserted) => set({ usbInserted }),
      setPointerTrailsEnabled: (pointerTrailsEnabled) => set({ pointerTrailsEnabled }),
      setPointerTrailLength: (pointerTrailLength) => set({ pointerTrailLength }),
      setCtrlSonarEnabled: (ctrlSonarEnabled) => set({ ctrlSonarEnabled }),
      completeMission: (missionId) => {
        const prev = get().completedMissions;
        if (prev.includes(missionId)) return;
        try {
          soundEngine.playMissionComplete();
        } catch {
          /* audio unavailable */
        }
        set({ completedMissions: [...prev, missionId] });
      },

      setIntroOpen: (introOpen) => set({ introOpen }),
      replayIntro: () => set({ introOpen: true }),
      setGuideOpen: (guideOpen) => set({ guideOpen }),
      triggerSpotlight: (id) => {
        if (spotlightTimer !== null) {
          window.clearTimeout(spotlightTimer);
          spotlightTimer = null;
        }
        set({ spotlightId: id });
        spotlightTimer = window.setTimeout(() => {
          set({ spotlightId: null });
          spotlightTimer = null;
        }, 4000);
      },
      setProfileOpen: (profileOpen) => set({ profileOpen }),
      setArchiveTrialOpen: (archiveTrialOpen) => set({ archiveTrialOpen }),
      setFloppyModalOpen: (floppyModalOpen) => set({ floppyModalOpen }),

      unlockAchievement: (id) => {
        const current = get().unlockedAchievements;
        if (current.includes(id)) return;
        const def = ACHIEVEMENT_DEFS.find((a) => a.id === id);
        if (!def) return;
        if (achTimer !== null) {
          window.clearTimeout(achTimer);
          achTimer = null;
        }
        try {
          soundEngine.playAchievementChime();
        } catch {
          /* audio unavailable */
        }
        set({
          unlockedAchievements: [...current, id],
          achievementToast: def,
        });
        achTimer = window.setTimeout(() => {
          set({ achievementToast: null });
          achTimer = null;
        }, 4200);
      },

      recordVisitedEra: (era) => {
        const prev = get().visitedEras;
        if (prev.includes(era)) return;
        const next = [...prev, era];
        set({ visitedEras: next });
        if (next.length >= 3) {
          get().unlockAchievement('time-traveler');
        }
      },

      dismissAchievementToast: () => {
        if (achTimer !== null) {
          window.clearTimeout(achTimer);
          achTimer = null;
        }
        set({ achievementToast: null });
      },

      openScreensaver: () =>
        set({
          screensaverOpen: true,
          screensaverOpenedAt: Date.now(),
        }),
      closeScreensaver: () => set({ screensaverOpen: false }),
      setClockFlyoutOpen: (clockFlyoutOpen) => set({ clockFlyoutOpen }),
      setRunOpen: (runOpen) => set({ runOpen }),
      setWinverOpen: (winverOpen) => set({ winverOpen }),
      setPersonalizeOpen: (personalizeOpen) => set({ personalizeOpen }),
      setTaskMgrOpen: (taskMgrOpen) => set({ taskMgrOpen }),
      setSwitcher: ({ open, ids, index }) =>
        set((s) => ({
          switcherOpen: open,
          switcherIds: ids ?? s.switcherIds,
          switcherIndex: index ?? s.switcherIndex,
        })),
      setLockOpen: (lockOpen) => set({ lockOpen }),
      setStickyKeysOpen: (stickyKeysOpen) => set({ stickyKeysOpen }),
      setClippyOpen: (clippyOpen) => set({ clippyOpen }),
      setWidgetsOpen: (widgetsOpen) => set({ widgetsOpen }),
      setActionCenterOpen: (actionCenterOpen) => set({ actionCenterOpen }),
      setRecycleConfirmOpen: (recycleConfirmOpen) => set({ recycleConfirmOpen }),
      setRecycleBinOpen: (recycleBinOpen) => set({ recycleBinOpen }),
      setDxdiagOpen: (dxdiagOpen) => set({ dxdiagOpen }),
      setIllegalOpOpen: (illegalOpOpen) => set({ illegalOpOpen }),
      setShellRestarting: (shellRestarting) => set({ shellRestarting }),
      setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
      setMousePropsOpen: (mousePropsOpen) => set({ mousePropsOpen }),
      setSystemPropsOpen: (systemPropsOpen) => set({ systemPropsOpen }),
      setFreezeGlitchOpen: (freezeGlitchOpen) => set({ freezeGlitchOpen }),
      setFileCopyOpen: (fileCopyOpen) => set({ fileCopyOpen }),
      setSetupWizardTarget: (setupWizardTarget) => set({ setupWizardTarget }),
      setBiosOpen: (biosOpen) => set({ biosOpen }),
      setSearchCompanionOpen: (searchCompanionOpen) => set({ searchCompanionOpen }),
      setAchievementsOpen: (achievementsOpen) => set({ achievementsOpen }),
      setTimelapseActive: (timelapseActive) => set({ timelapseActive }),

      pushNotification: (title, body) => {
        const item: NotificationItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title,
          body,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        if (bannerTimer !== null) {
          window.clearTimeout(bannerTimer);
          bannerTimer = null;
        }
        set((s) => ({
          notifications: [item, ...s.notifications].slice(0, 15),
          activeBanner: item,
        }));
        bannerTimer = window.setTimeout(() => {
          set({ activeBanner: null });
          bannerTimer = null;
        }, 4500);
      },
      dismissBanner: () => {
        if (bannerTimer !== null) {
          window.clearTimeout(bannerTimer);
          bannerTimer = null;
        }
        set({ activeBanner: null });
      },
      clearNotifications: () => set({ notifications: [], activeBanner: null }),
    }),
    {
      name: 'wes-realism-v2',
      version: 2,
      partialize: (s) => ({
        screensaverMode: s.screensaverMode,
        win95Scheme: s.win95Scheme,
        aeroGlassTint: s.aeroGlassTint,
        aeroGlassAlpha: s.aeroGlassAlpha,
        accentColor: s.accentColor,
        gadgetsVisible: s.gadgetsVisible,
        stickyNoteText: s.stickyNoteText,
        runHistory: s.runHistory,
        unlockedAchievements: s.unlockedAchievements,
        visitedEras: s.visitedEras,
        hwAcousticsEnabled: s.hwAcousticsEnabled,
        biosCpuClock: s.biosCpuClock,
        biosBootSpeed: s.biosBootSpeed,
        biosDefaultEra: s.biosDefaultEra,
        bezelEnabled: s.bezelEnabled,
        userName: s.userName,
        userAvatarId: s.userAvatarId,
        completedMissions: s.completedMissions,
        floppyInserted: s.floppyInserted,
        pointerTrailsEnabled: s.pointerTrailsEnabled,
        pointerTrailLength: s.pointerTrailLength,
        ctrlSonarEnabled: s.ctrlSonarEnabled,
      }),
    },
  ),
);
