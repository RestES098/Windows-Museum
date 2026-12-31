/**
 * Phase 5A-R3: Centralized Persistent Reactive SystemSettingsStore & Live Security Health Aggregator
 * Persisted in localStorage ('win_sim_sys_settings_v1').
 * Broadcasts live changes via React Context + CustomEvent so Desktop, Taskbar, Clock/Calendar (Jalali/Gregorian),
 * Display Filters, Notifications (Do Not Disturb), Window Physics (Snap/Layouts/Shake/Peek),
 * Audio Mixer, Power Saver, Browser Offline (Airplane Mode), Folder Options, and System Restore Points stay 100% in sync.
 */
import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { EraId } from '../kernel/types';

export type ColorFilterMode = 'none' | 'grayscale' | 'inverted' | 'sepia';
export type WallpaperFitMode = 'fill' | 'fit' | 'stretch' | 'tile' | 'center';
export type ScreenSaverMode = 'none' | 'starfield' | 'flying_windows' | 'mystify' | 'pipes';
export type ResolutionLabel =
  | '800x600'
  | '1024x768'
  | '1280x1024'
  | '1366x768'
  | '1920x1080'
  | '2560x1440';
export type UiScaleOption = 90 | 100 | 110 | 125;
export type DesktopIconSizeOption = 'small' | 'medium' | 'large';
export type TaskbarCombineMode = 'always' | 'whenFull' | 'never';
export type CalendarTypeOption = 'gregorian' | 'jalali';
export type FirstDayOption = 'sat' | 'sun' | 'mon';
export type CursorStyleOption = 'default' | 'large' | 'dark' | 'inverted';
export type PowerPlanOption = 'saver' | 'balanced' | 'high' | 'ultimate';
export type DnsProfileOption = 'auto' | '1.1.1.1' | '8.8.8.8' | 'local';
export type Win31ColorSchemeOption = 'default' | 'hotdog' | 'plasma' | 'fluorescent';

export type SystemSettingsCore = {
  // Display & Visuals
  brightness: number; // 40..120
  nightLightEnabled: boolean;
  nightLightStrength: number; // 15..85
  colorFilter: ColorFilterMode;
  highContrast: boolean;
  reducedMotion: boolean;
  clearTypeLevel: 1 | 2 | 3 | 4;
  resolutionLabel: ResolutionLabel;
  uiScale: UiScaleOption;
  wallpaperFit: WallpaperFitMode;
  wallpaperFitVersion?: number;

  // Screen Saver
  screenSaver: ScreenSaverMode;
  screenSaverWaitMin: 1 | 5 | 10 | 15;
  screenSaverOnResumeLogon: boolean;

  // Desktop Icons
  showDesktopIconsMaster: boolean;
  showThisPc: boolean;
  showRecycleBin: boolean;
  showControlPanelIcon: boolean;
  showNetworkIcon: boolean;
  desktopIconSize: DesktopIconSizeOption;

  // Storage (Live C: capacity synced with Storage Sense & Add/Remove)
  storageUsedGb: number;

  // Taskbar & Clock / Region
  taskbarAlignment: 'center' | 'left';
  taskbarAutoHide: boolean;
  taskbarSmallButtons: boolean;
  taskbarShowSearch: boolean;
  taskbarShowTaskView: boolean;
  taskbarShowWidgets: boolean;
  taskbarCombineMode: TaskbarCombineMode;
  clock24h: boolean;
  clockShowSeconds: boolean;
  calendarType: CalendarTypeOption;
  firstDayOfWeek: FirstDayOption;

  // Multitasking & Window Physics
  snapEnabled: boolean;
  snapLayoutsEnabled: boolean;
  aeroShakeEnabled: boolean;
  aeroPeekEnabled: boolean;

  // Mouse, Keyboard & Sound Mixer
  mouseSwapButtons: boolean;
  cursorStyle: CursorStyleOption;
  cursorSpeed: number; // 1..10
  doubleClickMs: number; // 250..700
  volMaster: number; // 0..100
  volSystem: number;
  volBrowser: number;
  volMedia: number;
  monoAudio: boolean;
  spatialSound: boolean;
  systemSoundsEnabled: boolean;

  // Power, Network & Notifications
  powerPlan: PowerPlanOption;
  energySaver: boolean;
  screenTimeoutMin: 5 | 15 | 30 | 0;
  airplaneMode: boolean;
  wifiEnabled: boolean;
  meteredConnection: boolean;
  dnsProfile: DnsProfileOption;
  doNotDisturb: boolean;
  privacyLocation: boolean;
  privacyCamera: boolean;
  privacyMic: boolean;
  privacyDiagnostics: boolean;
  gameMode: boolean;

  // Folder Options (Prepping Phase 5B VFS)
  showHiddenFiles: boolean;
  showFileExtensions: boolean;
  singleClickOpen: boolean;
  showPreviewHandlers: boolean;

  // Security Tray Preference
  xpAlwaysShowTrayShield: boolean;
  uacEnabled: boolean;
  uacLevel: 0 | 1 | 2 | 3;
  xpBootSafeModeNext: boolean;
  xpBootTimeoutSec: number;

  // Per-Era Isolated Accent Colors (Phase 5A-F5)
  win8Accent: string;
  win10Accent: string;
  win11Accent: string;
  accentIsolationVersion?: number;

  // Early Era Theme & Shell Options (Phase 5F-2A-Final)
  win31ColorScheme: Win31ColorSchemeOption;
  win98ChannelBar: boolean;

  // Phase 5G-1 / 5H-Final: Studio Sound Scheme Override ('auto' follows active era)
  soundSchemeOverride: 'auto' | EraId | '98' | 'vista-glass' | 'vista-pearl';
};

export interface SystemRestorePoint {
  id: string;
  label: string;
  era: string;
  createdAt: number;
  snapshot: SystemSettingsCore;
}

export interface SystemSettingsState extends SystemSettingsCore {
  restorePoints: SystemRestorePoint[];
}

export const SYSTEM_SETTINGS_STORAGE_KEY = 'win_sim_sys_settings_v1';
export const SYSTEM_SETTINGS_CHANGE_EVENT = 'win-sim-sys-settings-change';
export const SECURITY_CHANGE_EVENT = 'win-sim-security-change';

const DEFAULT_CORE: SystemSettingsCore = {
  brightness: 100,
  nightLightEnabled: false,
  nightLightStrength: 45,
  colorFilter: 'none',
  highContrast: false,
  reducedMotion: false,
  clearTypeLevel: 2,
  resolutionLabel: '1920x1080',
  uiScale: 100,
  wallpaperFit: 'stretch',
  wallpaperFitVersion: 2,

  screenSaver: 'starfield',
  screenSaverWaitMin: 5,
  screenSaverOnResumeLogon: false,

  showDesktopIconsMaster: true,
  showThisPc: true,
  showRecycleBin: true,
  showControlPanelIcon: true,
  showNetworkIcon: true,
  desktopIconSize: 'medium',
  storageUsedGb: 64.2,

  taskbarAlignment: 'center',
  taskbarAutoHide: false,
  taskbarSmallButtons: false,
  taskbarShowSearch: true,
  taskbarShowTaskView: true,
  taskbarShowWidgets: true,
  taskbarCombineMode: 'always',
  clock24h: true,
  clockShowSeconds: false,
  calendarType: 'gregorian',
  firstDayOfWeek: 'sat',

  snapEnabled: true,
  snapLayoutsEnabled: true,
  aeroShakeEnabled: true,
  aeroPeekEnabled: true,

  mouseSwapButtons: false,
  cursorStyle: 'default',
  cursorSpeed: 6,
  doubleClickMs: 450,
  volMaster: 75,
  volSystem: 80,
  volBrowser: 85,
  volMedia: 85,
  monoAudio: false,
  spatialSound: false,
  systemSoundsEnabled: true,

  powerPlan: 'balanced',
  energySaver: false,
  screenTimeoutMin: 15,
  airplaneMode: false,
  wifiEnabled: true,
  meteredConnection: false,
  dnsProfile: 'auto',
  doNotDisturb: false,
  privacyLocation: false,
  privacyCamera: true,
  privacyMic: true,
  privacyDiagnostics: false,
  gameMode: true,

  showHiddenFiles: false,
  showFileExtensions: true,
  singleClickOpen: false,
  showPreviewHandlers: true,

  xpAlwaysShowTrayShield: false,
  uacEnabled: true,
  uacLevel: 2,
  xpBootSafeModeNext: false,
  xpBootTimeoutSec: 15,

  win8Accent: '#0072C6',
  win10Accent: '#0078D7',
  win11Accent: '#0067C0',
  accentIsolationVersion: 2,

  win31ColorScheme: 'default',
  win98ChannelBar: false,
  soundSchemeOverride: 'auto',
};

function makeInitialState(): SystemSettingsState {
  return {
    ...DEFAULT_CORE,
    restorePoints: [
      {
        id: 'rp-initial-museum',
        label: 'Initial Museum Checkpoint',
        era: 'all',
        createdAt: Date.now(),
        snapshot: { ...DEFAULT_CORE },
      },
    ],
  };
}

function stripCore(s: SystemSettingsState): SystemSettingsCore {
  const { restorePoints: _rp, ...core } = s;
  return core;
}

let cachedState: SystemSettingsState | null = null;
const listeners = new Set<(next: SystemSettingsState) => void>();

export function getSystemSettings(): SystemSettingsState {
  if (cachedState) return cachedState;
  try {
    const raw = localStorage.getItem(SYSTEM_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SystemSettingsState>;
      const initial = makeInitialState();
      const needsFitMigration = parsed.wallpaperFitVersion !== 2;
      const needsAccentMigration = parsed.accentIsolationVersion !== 2;
      const leakedOranges = new Set(['#d83b01', '#ea580c', '#e65100']);
      const cleanWin10Accent =
        typeof parsed.win10Accent === 'string' &&
        (!needsAccentMigration || !leakedOranges.has(parsed.win10Accent.trim().toLowerCase()))
          ? parsed.win10Accent
          : '#0078D7';
      const cleanWin11Accent =
        typeof parsed.win11Accent === 'string' &&
        (!needsAccentMigration || !leakedOranges.has(parsed.win11Accent.trim().toLowerCase()))
          ? parsed.win11Accent
          : '#0067C0';
      cachedState = {
        ...initial,
        ...parsed,
        wallpaperFit: needsFitMigration ? 'stretch' : (parsed.wallpaperFit ?? 'stretch'),
        wallpaperFitVersion: 2,
        win8Accent: typeof parsed.win8Accent === 'string' ? parsed.win8Accent : '#0072C6',
        win10Accent: cleanWin10Accent,
        win11Accent: cleanWin11Accent,
        accentIsolationVersion: 2,
        win31ColorScheme:
          parsed.win31ColorScheme === 'hotdog' ||
          parsed.win31ColorScheme === 'plasma' ||
          parsed.win31ColorScheme === 'fluorescent'
            ? parsed.win31ColorScheme
            : 'default',
        win98ChannelBar: Boolean(parsed.win98ChannelBar),
        soundSchemeOverride:
          parsed.soundSchemeOverride === '1.0' ||
          parsed.soundSchemeOverride === '3.1' ||
          parsed.soundSchemeOverride === '95' ||
          parsed.soundSchemeOverride === '98' ||
          parsed.soundSchemeOverride === 'xp' ||
          parsed.soundSchemeOverride === 'vista' ||
          parsed.soundSchemeOverride === 'vista-glass' ||
          parsed.soundSchemeOverride === 'vista-pearl' ||
          parsed.soundSchemeOverride === '7' ||
          parsed.soundSchemeOverride === '8' ||
          parsed.soundSchemeOverride === '10' ||
          parsed.soundSchemeOverride === '11'
            ? parsed.soundSchemeOverride
            : 'auto',
        uacEnabled: typeof parsed.uacEnabled === 'boolean' ? parsed.uacEnabled : true,
        uacLevel:
          parsed.uacLevel === 0 ||
          parsed.uacLevel === 1 ||
          parsed.uacLevel === 2 ||
          parsed.uacLevel === 3
            ? parsed.uacLevel
            : 2,
        xpBootSafeModeNext: Boolean(parsed.xpBootSafeModeNext),
        xpBootTimeoutSec:
          typeof parsed.xpBootTimeoutSec === 'number' && Number.isFinite(parsed.xpBootTimeoutSec)
            ? Math.max(3, Math.min(30, Math.round(parsed.xpBootTimeoutSec)))
            : 15,
        storageUsedGb: typeof parsed.storageUsedGb === 'number' ? parsed.storageUsedGb : 64.2,
        showDesktopIconsMaster:
          typeof parsed.showDesktopIconsMaster === 'boolean' ? parsed.showDesktopIconsMaster : true,
        restorePoints:
          Array.isArray(parsed.restorePoints) && parsed.restorePoints.length > 0
            ? parsed.restorePoints
            : initial.restorePoints,
      };
      if (needsFitMigration || needsAccentMigration) {
        try {
          localStorage.setItem(SYSTEM_SETTINGS_STORAGE_KEY, JSON.stringify(cachedState));
        } catch {
          /* ignore */
        }
      }
      return cachedState;
    }
  } catch {
    /* ignore storage errors */
  }
  cachedState = makeInitialState();
  return cachedState;
}

function persistAndEmit(next: SystemSettingsState): void {
  cachedState = next;
  try {
    localStorage.setItem(SYSTEM_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota errors */
  }
  listeners.forEach((fn) => fn(next));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SYSTEM_SETTINGS_CHANGE_EVENT, { detail: next }));
  }
}

export function updateSystemSettings(patch: Partial<SystemSettingsCore>): SystemSettingsState {
  const cur = getSystemSettings();
  const next: SystemSettingsState = { ...cur, ...patch };
  persistAndEmit(next);
  return next;
}

export function adjustStorageUsedGb(deltaGb: number): number {
  const cur = getSystemSettings();
  const nextGb = Math.max(12, Math.min(240, Math.round((cur.storageUsedGb + deltaGb) * 10) / 10));
  updateSystemSettings({ storageUsedGb: nextGb });
  return nextGb;
}

export function createRestorePoint(label: string, era: string): SystemRestorePoint {
  const cur = getSystemSettings();
  const trimmed = label.trim() || `Checkpoint (${new Date().toLocaleTimeString()})`;
  const point: SystemRestorePoint = {
    id: `rp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: trimmed,
    era,
    createdAt: Date.now(),
    snapshot: stripCore(cur),
  };
  persistAndEmit({
    ...cur,
    restorePoints: [point, ...cur.restorePoints].slice(0, 12),
  });
  return point;
}

export function applyRestorePoint(id: string): SystemRestorePoint | null {
  const cur = getSystemSettings();
  const found = cur.restorePoints.find((rp) => rp.id === id);
  if (!found) return null;
  persistAndEmit({
    ...found.snapshot,
    restorePoints: cur.restorePoints,
  });
  return found;
}

export function deleteRestorePoint(id: string): void {
  const cur = getSystemSettings();
  persistAndEmit({
    ...cur,
    restorePoints: cur.restorePoints.filter((rp) => rp.id !== id),
  });
}

export interface LiveAudioMix {
  master: number; // 0..1
  system: number; // 0..1
  browser: number; // 0..1
  media: number; // 0..1
  monoAudio: boolean;
  spatialSound: boolean;
  systemSoundsEnabled: boolean;
}

export function getLiveAudioMix(): LiveAudioMix {
  const s = getSystemSettings();
  return {
    master: Math.max(0, Math.min(1, s.volMaster / 100)),
    system: Math.max(0, Math.min(1, s.volSystem / 100)),
    browser: Math.max(0, Math.min(1, s.volBrowser / 100)),
    media: Math.max(0, Math.min(1, s.volMedia / 100)),
    monoAudio: s.monoAudio,
    spatialSound: s.spatialSound,
    systemSoundsEnabled: s.systemSoundsEnabled,
  };
}

export interface PendingResolutionChange {
  previous: ResolutionLabel;
  next: ResolutionLabel;
  secondsLeft: number;
}

const FOCUS_STORAGE_KEY = 'win_sim_focus_v1';

interface FocusPersistedState {
  completedToday: number;
  dailyGoal: number;
  dateKey: string;
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadFocusPersisted(): FocusPersistedState {
  try {
    const raw = localStorage.getItem(FOCUS_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<FocusPersistedState>;
      if (p.dateKey === getTodayKey()) {
        return {
          completedToday: Number(p.completedToday ?? 0),
          dailyGoal: Number(p.dailyGoal ?? 4),
          dateKey: getTodayKey(),
        };
      }
    }
  } catch {
    /* ignore */
  }
  return { completedToday: 0, dailyGoal: 4, dateKey: getTodayKey() };
}

function saveFocusPersisted(next: FocusPersistedState): void {
  try {
    localStorage.setItem(FOCUS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function notifySecurityStateChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SECURITY_CHANGE_EVENT));
  }
}

/* ============================================================================
 * REACT CONTEXT + HOOK
 * ============================================================================ */

interface SystemSettingsContextValue {
  settings: SystemSettingsState;
  update: (patch: Partial<SystemSettingsCore>) => void;
  createRestorePoint: (label: string, era: string) => SystemRestorePoint;
  applyRestorePoint: (id: string) => SystemRestorePoint | null;
  deleteRestorePoint: (id: string) => void;
  adjustStorageUsedGb: (deltaGb: number) => number;
  // Hoisted Global Pomodoro Focus Timer
  focusDurationSec: number;
  focusRemainingSec: number;
  focusRunning: boolean;
  focusAutoDnd: boolean;
  focusCompletedToday: number;
  focusDailyGoal: number;
  startFocus: () => void;
  pauseFocus: () => void;
  resetFocus: () => void;
  setFocusDurationSec: (sec: number) => void;
  setFocusAutoDnd: (val: boolean) => void;
  setFocusDailyGoal: (val: number) => void;
  // 15-Second Resolution Keep / Revert Flow
  pendingResolution: PendingResolutionChange | null;
  requestResolutionChange: (next: ResolutionLabel) => void;
  keepResolutionChange: () => void;
  revertResolutionChange: () => void;
  // Xbox Game Bar / FPS Performance HUD
  gameBarOpen: boolean;
  setGameBarOpen: (open: boolean) => void;
  toggleGameBar: () => void;
  // Global Idle Screen Saver 5-Second Test Trigger
  idleScreensaverTestNonce: number;
  triggerIdleScreensaverTest: () => void;
}

const SystemSettingsContext = createContext<SystemSettingsContextValue | null>(null);

export const SystemSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SystemSettingsState>(() => getSystemSettings());

  // Global Pomodoro Focus Timer
  const [focusDurationSec, setFocusDurationSecState] = useState<number>(25 * 60);
  const [focusRemainingSec, setFocusRemainingSec] = useState<number>(25 * 60);
  const [focusRunning, setFocusRunning] = useState<boolean>(false);
  const [focusAutoDnd, setFocusAutoDnd] = useState<boolean>(true);
  const [focusPersisted, setFocusPersisted] = useState<FocusPersistedState>(() => loadFocusPersisted());

  // 15s Resolution Keep/Revert
  const [pendingResolution, setPendingResolution] = useState<PendingResolutionChange | null>(null);

  // Game Bar HUD
  const [gameBarOpen, setGameBarOpen] = useState<boolean>(false);

  // 5s Idle Screen Saver Test Trigger
  const [idleScreensaverTestNonce, setIdleScreensaverTestNonce] = useState<number>(0);

  useEffect(() => {
    const onSub = (next: SystemSettingsState) => setSettings(next);
    listeners.add(onSub);
    const onStorage = (e: StorageEvent) => {
      if (e.key === SYSTEM_SETTINGS_STORAGE_KEY) {
        cachedState = null;
        setSettings(getSystemSettings());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(onSub);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Global Pomodoro Tick (survives closing Settings!)
  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusRemainingSec((cur) => {
        if (cur <= 1) {
          window.setTimeout(() => {
            setFocusRunning(false);
            if (focusAutoDnd) {
              updateSystemSettings({ doNotDisturb: false });
            }
            setFocusPersisted((prev) => {
              const nextP: FocusPersistedState = {
                ...prev,
                completedToday: prev.completedToday + 1,
                dateKey: getTodayKey(),
              };
              saveFocusPersisted(nextP);
              return nextP;
            });
            void import('../browser/retroBrowserAudio').then((m) => m.playSnapPop(false));
            void import('./EraNotificationToast').then((m) => {
              const isFa =
                typeof document !== 'undefined' &&
                document.documentElement.dir === 'rtl';
              m.emitOsNotification({
                title: isFa ? 'جلسه تمرکز به پایان رسید' : 'Focus Session Complete',
                body: isFa
                  ? 'آفرین! یک استراحت ۵ دقیقه‌ای انجام دهید.'
                  : 'Great work! Take a 5-minute break before your next session.',
                appName: 'Focus Sessions',
                iconKind: 'system',
              });
            });
          }, 0);
          return focusDurationSec;
        }
        return cur - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, focusDurationSec, focusAutoDnd]);

  // 15s Resolution Keep/Revert Countdown
  useEffect(() => {
    if (!pendingResolution) return;
    if (pendingResolution.secondsLeft <= 0) {
      updateSystemSettings({ resolutionLabel: pendingResolution.previous });
      setPendingResolution(null);
      return;
    }
    const id = window.setTimeout(() => {
      setPendingResolution((cur) =>
        cur ? { ...cur, secondsLeft: Math.max(0, cur.secondsLeft - 1) } : null,
      );
    }, 1000);
    return () => window.clearTimeout(id);
  }, [pendingResolution]);

  const startFocus = () => {
    if (focusRemainingSec <= 0) setFocusRemainingSec(focusDurationSec);
    if (focusAutoDnd) updateSystemSettings({ doNotDisturb: true });
    setFocusRunning(true);
    void import('../browser/retroBrowserAudio').then((m) => m.playHardwarePlugChime(false));
  };

  const pauseFocus = () => {
    setFocusRunning(false);
    if (focusAutoDnd) updateSystemSettings({ doNotDisturb: false });
  };

  const resetFocus = () => {
    setFocusRunning(false);
    setFocusRemainingSec(focusDurationSec);
    if (focusAutoDnd) updateSystemSettings({ doNotDisturb: false });
  };

  const setFocusDurationSec = (sec: number) => {
    setFocusRunning(false);
    setFocusDurationSecState(sec);
    setFocusRemainingSec(sec);
  };

  const setFocusDailyGoal = (val: number) => {
    const clamped = Math.max(1, Math.min(12, val));
    setFocusPersisted((prev) => {
      const nextP: FocusPersistedState = { ...prev, dailyGoal: clamped, dateKey: getTodayKey() };
      saveFocusPersisted(nextP);
      return nextP;
    });
  };

  const requestResolutionChange = (next: ResolutionLabel) => {
    const cur = getSystemSettings().resolutionLabel;
    if (cur === next) return;
    updateSystemSettings({ resolutionLabel: next });
    setPendingResolution({ previous: cur, next, secondsLeft: 15 });
  };

  const keepResolutionChange = () => {
    setPendingResolution(null);
  };

  const revertResolutionChange = () => {
    if (pendingResolution) {
      updateSystemSettings({ resolutionLabel: pendingResolution.previous });
      setPendingResolution(null);
    }
  };

  const toggleGameBar = () => setGameBarOpen((o) => !o);

  const triggerIdleScreensaverTest = () => setIdleScreensaverTestNonce((n) => n + 1);

  const value: SystemSettingsContextValue = {
    settings,
    update: (patch) => {
      updateSystemSettings(patch);
    },
    createRestorePoint,
    applyRestorePoint,
    deleteRestorePoint,
    adjustStorageUsedGb,
    focusDurationSec,
    focusRemainingSec,
    focusRunning,
    focusAutoDnd,
    focusCompletedToday: focusPersisted.completedToday,
    focusDailyGoal: focusPersisted.dailyGoal,
    startFocus,
    pauseFocus,
    resetFocus,
    setFocusDurationSec,
    setFocusAutoDnd,
    setFocusDailyGoal,
    pendingResolution,
    requestResolutionChange,
    keepResolutionChange,
    revertResolutionChange,
    gameBarOpen,
    setGameBarOpen,
    toggleGameBar,
    idleScreensaverTestNonce,
    triggerIdleScreensaverTest,
  };

  return React.createElement(SystemSettingsContext.Provider, { value }, children);
};

export function useSystemSettings(): SystemSettingsContextValue {
  const ctx = useContext(SystemSettingsContext);
  const [fallbackState, setFallbackState] = useState<SystemSettingsState>(() => getSystemSettings());

  useEffect(() => {
    if (ctx) return;
    const onSub = (next: SystemSettingsState) => setFallbackState(next);
    listeners.add(onSub);
    return () => {
      listeners.delete(onSub);
    };
  }, [ctx]);

  if (ctx) return ctx;
  return {
    settings: fallbackState,
    update: (patch) => {
      updateSystemSettings(patch);
    },
    createRestorePoint,
    applyRestorePoint,
    deleteRestorePoint,
    adjustStorageUsedGb,
    focusDurationSec: 25 * 60,
    focusRemainingSec: 25 * 60,
    focusRunning: false,
    focusAutoDnd: true,
    focusCompletedToday: loadFocusPersisted().completedToday,
    focusDailyGoal: loadFocusPersisted().dailyGoal,
    startFocus: () => {},
    pauseFocus: () => {},
    resetFocus: () => {},
    setFocusDurationSec: () => {},
    setFocusAutoDnd: () => {},
    setFocusDailyGoal: () => {},
    pendingResolution: null,
    requestResolutionChange: (next) => {
      updateSystemSettings({ resolutionLabel: next });
    },
    keepResolutionChange: () => {},
    revertResolutionChange: () => {},
    gameBarOpen: false,
    setGameBarOpen: () => {},
    toggleGameBar: () => {},
    idleScreensaverTestNonce: 0,
    triggerIdleScreensaverTest: () => {},
  };
}

/* ============================================================================
 * LIVE SECURITY HEALTH AGGREGATOR (XP SP2, Vista, Win 7/8, Win 10, Win 11)
 * ============================================================================ */

export interface SecurityHealthSummary {
  status: 'healthy' | 'warning' | 'critical';
  summaryEn: string;
  summaryFa: string;
  alertsEn: string[];
  alertsFa: string[];
  visibleInTray: boolean;
  xpFirewallOn: boolean;
  xpUpdatesOn: boolean;
  xpAvOn: boolean;
  defenderRealTime: boolean;
  defenderThreats: number;
  modernFirewallAllOn: boolean;
  modernMemoryIntegrity: boolean;
}

function safeJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function computeSecurityHealth(era: EraId): SecurityHealthSummary {
  const sys = getSystemSettings();

  const xpRaw =
    safeJson<{ firewall?: boolean; autoUpdates?: boolean; virusProtection?: boolean }>('win_sim_xp_sec_v2') ??
    safeJson<{ firewall?: boolean; autoUpdates?: boolean; virusProtection?: boolean }>('win_sim_xp_sec_v1');
  const xpFirewallOn = xpRaw?.firewall ?? true;
  const xpUpdatesOn = xpRaw?.autoUpdates ?? true;
  const xpAvOn = xpRaw?.virusProtection ?? true;

  const defRaw = safeJson<{ realTimeProtection?: boolean; threats?: Array<{ status?: string }> }>('win_sim_defender_v2');
  const defenderRealTime = defRaw?.realTimeProtection ?? true;
  const defenderThreats = Array.isArray(defRaw?.threats)
    ? defRaw.threats.filter((t) => t.status === 'active').length
    : 2;

  const modRaw = safeJson<{
    realTime?: boolean;
    firewallDomain?: boolean;
    firewallPrivate?: boolean;
    firewallPublic?: boolean;
    memoryIntegrity?: boolean;
    smartScreen?: boolean;
    threats?: Array<{ status?: string }>;
  }>('win_sim_modern_sec_v1');
  const modRealTime = modRaw?.realTime ?? true;
  const modFwDom = modRaw?.firewallDomain ?? true;
  const modFwPriv = modRaw?.firewallPrivate ?? true;
  const modFwPub = modRaw?.firewallPublic ?? true;
  const modernFirewallAllOn = modFwDom && modFwPriv && modFwPub;
  const modernMemoryIntegrity = modRaw?.memoryIntegrity ?? true;
  const modSmartScreen = modRaw?.smartScreen ?? true;
  const modThreats = Array.isArray(modRaw?.threats)
    ? modRaw.threats.filter((t) => t.status === 'active').length
    : 2;

  const alertsEn: string[] = [];
  const alertsFa: string[] = [];
  let status: 'healthy' | 'warning' | 'critical' = 'healthy';

  if (era === '1.0' || era === '3.1' || era === '95') {
    return {
      status: 'healthy',
      summaryEn: 'No built-in Security Center',
      summaryFa: 'بدون مرکز امنیت داخلی',
      alertsEn: [],
      alertsFa: [],
      visibleInTray: false,
      xpFirewallOn,
      xpUpdatesOn,
      xpAvOn,
      defenderRealTime,
      defenderThreats,
      modernFirewallAllOn,
      modernMemoryIntegrity,
    };
  }

  if (era === 'xp') {
    if (!xpFirewallOn) {
      status = 'critical';
      alertsEn.push('Windows Firewall is turned OFF');
      alertsFa.push('فایروال ویندوز خاموش است');
    }
    if (!xpAvOn) {
      status = 'critical';
      alertsEn.push('Virus Protection is turned OFF');
      alertsFa.push('محافظت در برابر ویروس خاموش است');
    }
    if (!xpUpdatesOn) {
      if (status === 'healthy') status = 'warning';
      alertsEn.push('Automatic Updates are disabled');
      alertsFa.push('به‌روزرسانی خودکار غیرفعال است');
    }
    return {
      status,
      summaryEn:
        status === 'healthy'
          ? 'Your computer is protected'
          : 'Your computer might be at risk',
      summaryFa:
        status === 'healthy'
          ? 'کامپیوتر شما محافظت می‌شود'
          : 'کامپیوتر شما ممکن است در معرض خطر باشد',
      alertsEn,
      alertsFa,
      visibleInTray: status !== 'healthy' || sys.xpAlwaysShowTrayShield,
      xpFirewallOn,
      xpUpdatesOn,
      xpAvOn,
      defenderRealTime,
      defenderThreats,
      modernFirewallAllOn,
      modernMemoryIntegrity,
    };
  }

  if (era === 'vista' || era === '7' || era === '8') {
    if (!defenderRealTime) {
      status = 'critical';
      alertsEn.push('Windows Defender Real-Time Protection is OFF');
      alertsFa.push('محافظت بلادرنگ Windows Defender خاموش است');
    }
    if (defenderThreats > 0) {
      if (status === 'healthy') status = 'warning';
      alertsEn.push(`${defenderThreats} nostalgic item(s) detected by Defender`);
      alertsFa.push(`${defenderThreats} مورد تاریخی مشکوک در Defender شناسایی شد`);
    }
    return {
      status,
      summaryEn:
        status === 'critical'
          ? 'Action required: PC at risk'
          : status === 'warning'
            ? `${defenderThreats} item(s) need review`
            : 'No issues detected',
      summaryFa:
        status === 'critical'
          ? 'اقدام فوری: سیستم در معرض خطر'
          : status === 'warning'
            ? `${defenderThreats} مورد نیازمند بررسی`
            : 'هیچ مشکلی شناسایی نشد',
      alertsEn,
      alertsFa,
      visibleInTray: true,
      xpFirewallOn,
      xpUpdatesOn,
      xpAvOn,
      defenderRealTime,
      defenderThreats,
      modernFirewallAllOn,
      modernMemoryIntegrity,
    };
  }

  // Win 10 & Win 11
  if (!modRealTime) {
    status = 'critical';
    alertsEn.push('Virus & threat real-time protection is OFF');
    alertsFa.push('محافظت بلادرنگ ضدویروس خاموش است');
  }
  if (!modernFirewallAllOn) {
    status = 'critical';
    const off: string[] = [];
    if (!modFwDom) off.push('Domain');
    if (!modFwPriv) off.push('Private');
    if (!modFwPub) off.push('Public');
    alertsEn.push(`Firewall OFF (${off.join(', ')})`);
    alertsFa.push(`فایروال خاموش (${off.join(' / ')})`);
  }
  if (!modernMemoryIntegrity && era === '11') {
    if (status === 'healthy') status = 'warning';
    alertsEn.push('Core Isolation (Memory Integrity) is OFF');
    alertsFa.push('ایزوله‌سازی هسته (HVCI) خاموش است');
  }
  if (!modSmartScreen) {
    if (status === 'healthy') status = 'warning';
    alertsEn.push('SmartScreen filter is OFF');
    alertsFa.push('فیلتر SmartScreen خاموش است');
  }
  if (modThreats > 0 && status === 'healthy') {
    status = 'warning';
    alertsEn.push(`${modThreats} item(s) waiting in Defender`);
    alertsFa.push(`${modThreats} مورد در انتظار بررسی Defender`);
  }

  return {
    status,
    summaryEn:
      status === 'critical'
        ? 'Action needed — PC unprotected'
        : status === 'warning'
          ? 'Actions recommended'
          : 'No actions needed — Protected',
    summaryFa:
      status === 'critical'
        ? 'نیاز به اقدام — سیستم بدون محافظت'
        : status === 'warning'
          ? 'اقدامات پیشنهادی موجود است'
          : 'سیستم کاملاً ایمن و محافظت‌شده است',
    alertsEn,
    alertsFa,
    visibleInTray: true,
    xpFirewallOn,
    xpUpdatesOn,
    xpAvOn,
    defenderRealTime: modRealTime,
    defenderThreats: modThreats,
    modernFirewallAllOn,
    modernMemoryIntegrity,
  };
}

export function useSecurityHealth(era: EraId): SecurityHealthSummary {
  const [health, setHealth] = useState<SecurityHealthSummary>(() => computeSecurityHealth(era));

  useEffect(() => {
    const refresh = () => setHealth(computeSecurityHealth(era));
    refresh();
    window.addEventListener(SECURITY_CHANGE_EVENT, refresh);
    window.addEventListener('wes:defender-v2-change', refresh);
    window.addEventListener('wes:modern-sec-change', refresh);
    window.addEventListener(SYSTEM_SETTINGS_CHANGE_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(SECURITY_CHANGE_EVENT, refresh);
      window.removeEventListener('wes:defender-v2-change', refresh);
      window.removeEventListener('wes:modern-sec-change', refresh);
      window.removeEventListener(SYSTEM_SETTINGS_CHANGE_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [era]);

  return health;
}

/* ============================================================================
 * Phase 5F-2B-Ultra: Win 7 Superbar Live Taskbar Progress Bus (cached snapshot)
 * ========================================================================== */

export interface TaskbarProgressState {
  appId: string;
  percent: number;
  state: 'normal' | 'paused' | 'error';
}

let cachedTaskbarProgress: TaskbarProgressState | null = null;
const progressListeners = new Set<() => void>();

export function getTaskbarProgress(): TaskbarProgressState | null {
  return cachedTaskbarProgress;
}

export function setTaskbarProgress(next: TaskbarProgressState | null): void {
  if (next === null && cachedTaskbarProgress === null) return;
  if (next !== null) {
    const clamped = Math.max(0, Math.min(100, Math.round(next.percent)));
    if (
      cachedTaskbarProgress &&
      cachedTaskbarProgress.appId === next.appId &&
      cachedTaskbarProgress.percent === clamped &&
      cachedTaskbarProgress.state === next.state
    ) {
      return;
    }
    cachedTaskbarProgress = { appId: next.appId, percent: clamped, state: next.state };
  } else {
    cachedTaskbarProgress = null;
  }
  progressListeners.forEach((fn) => fn());
}

function subscribeTaskbarProgress(cb: () => void): () => void {
  progressListeners.add(cb);
  return () => {
    progressListeners.delete(cb);
  };
}

export function useTaskbarProgress(): TaskbarProgressState | null {
  return useSyncExternalStore(
    subscribeTaskbarProgress,
    getTaskbarProgress,
    getTaskbarProgress,
  );
}
