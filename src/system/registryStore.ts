/**
 * Phase 5D-1: Live OS-Bound Windows Registry Engine (`regedit.exe` backend)
 * - 5 authentic hives: HKCR, HKCU, HKLM, HKU, HKCC
 * - Persisted in localStorage (`win_sim_regedit_v1`) with immutable snapshot cache
 *   so `useSyncExternalStore` never triggers infinite re-render loops.
 * - Live bidirectional bindings to `SystemSettingsStore`, `useRegistry` (kernel),
 *   `useRealismStore`, and `eraAvatars` (`RegisteredOwner`).
 * - Pure TypeScript `.reg` Version 5.00 exporter & parser (supports delete key/value,
 *   REG_SZ, REG_DWORD, REG_BINARY, REG_EXPAND_SZ, default `@` value).
 * - Zero Unicode emojis.
 */
import { useSyncExternalStore } from 'react';
import { useRealismStore } from '../components/realismStore';
import { loadUserProfile, saveUserProfile } from '../data/eraAvatars';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { SIM_REG_PATH, getValue as getKernelValue, useRegistry } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { WallpaperFitMode } from './systemSettingsStore';
import { getSystemSettings, updateSystemSettings } from './systemSettingsStore';
import { completeQuest } from './questsStore';

export type RegistryValueType = 'REG_SZ' | 'REG_DWORD' | 'REG_BINARY' | 'REG_EXPAND_SZ';

export interface RegistryValueEntry {
  type: RegistryValueType;
  data: string | number;
}

export interface RegistryKeyNode {
  values: Record<string, RegistryValueEntry>;
  subkeys: Record<string, RegistryKeyNode>;
}

export type RegistryHiveMap = Record<string, RegistryKeyNode>;

export interface RegistryFavorite {
  id: string;
  labelEn: string;
  labelFa: string;
  path: string;
}

export interface RegistrySearchHit {
  path: string;
  valueName?: string;
  matchType: 'key' | 'value' | 'data';
  preview: string;
}

export interface RegistryStoreSnapshot {
  hives: RegistryHiveMap;
  favorites: RegistryFavorite[];
  lastModifiedAt: number;
  revision: number;
}

export interface RegMergeRequest {
  fileName: string;
  content: string;
  sourcePath?: string;
}

export interface ParsedRegOp {
  kind: 'create-key' | 'delete-key' | 'set-value' | 'delete-value';
  keyPath: string;
  valueName?: string;
  value?: RegistryValueEntry;
}

export interface LiveBindingInfo {
  id: string;
  keyPath: string;
  valueName: string;
  labelEn: string;
  labelFa: string;
  readLive: () => RegistryValueEntry;
  applyLive: (entry: RegistryValueEntry) => void;
}

export const REGEDIT_STORAGE_KEY = 'win_sim_regedit_v1';
export const REGEDIT_CHANGE_EVENT = 'wes:regedit-change';
export const REG_MERGE_EVENT = 'wes:merge-reg-file';

export const HIVE_ORDER = [
  'HKEY_CLASSES_ROOT',
  'HKEY_CURRENT_USER',
  'HKEY_LOCAL_MACHINE',
  'HKEY_USERS',
  'HKEY_CURRENT_CONFIG',
] as const;

export const CRITICAL_KEY_PREFIXES = [
  'HKEY_LOCAL_MACHINE\\SYSTEM\\CurrentControlSet\\Control\\Session Manager',
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion',
];

const DEFAULT_FAVORITES: RegistryFavorite[] = [
  {
    id: 'fav-personalize',
    labelEn: 'Personalize (Dark Mode & Glass)',
    labelFa: 'شخصی‌سازی (حالت تاریک و شفافیت)',
    path: 'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize',
  },
  {
    id: 'fav-advanced',
    labelEn: 'Explorer Advanced (Taskbar & Clock)',
    labelFa: 'تنظیمات پیشرفته اکسپلورر و تسکبار',
    path: 'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced',
  },
  {
    id: 'fav-desktop',
    labelEn: 'Desktop (Wallpaper & Screen Saver)',
    labelFa: 'دسکتاپ (تصویر زمینه و محافظ صفحه)',
    path: 'HKEY_CURRENT_USER\\Control Panel\\Desktop',
  },
  {
    id: 'fav-mouse',
    labelEn: 'Mouse (Trails & Swap Buttons)',
    labelFa: 'ماوس (ردپا و جابه‌جایی دکمه‌ها)',
    path: 'HKEY_CURRENT_USER\\Control Panel\\Mouse',
  },
  {
    id: 'fav-winnt',
    labelEn: 'Windows NT CurrentVersion',
    labelFa: 'نسخه ویندوز (RegisteredOwner)',
    path: 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion',
  },
  {
    id: 'fav-museum',
    labelEn: 'Windows Museum Metadata',
    labelFa: 'فراداده موزه ویندوز',
    path: 'HKEY_CURRENT_USER\\Software\\Windows Museum',
  },
];

function emptyNode(): RegistryKeyNode {
  return { values: {}, subkeys: {} };
}

function normalizePath(path: string): string {
  const parts = path
    .trim()
    .replace(/\//g, '\\')
    .split('\\')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return '';
  const alias = parts[0].toUpperCase();
  if (alias === 'HKCR') parts[0] = 'HKEY_CLASSES_ROOT';
  else if (alias === 'HKCU') parts[0] = 'HKEY_CURRENT_USER';
  else if (alias === 'HKLM') parts[0] = 'HKEY_LOCAL_MACHINE';
  else if (alias === 'HKU') parts[0] = 'HKEY_USERS';
  else if (alias === 'HKCC') parts[0] = 'HKEY_CURRENT_CONFIG';
  return parts.join('\\');
}

function splitPath(path: string): string[] {
  const norm = normalizePath(path);
  return norm ? norm.split('\\') : [];
}

function getKernelSimVal(name: string, fallback: string | number): string | number {
  const raw = getKernelValue(useRegistry.getState().tree, SIM_REG_PATH, name)?.data;
  return raw === undefined ? fallback : raw;
}

function setKernelSimVal(name: string, data: string | number): void {
  useRegistry.getState().setRegValue(SIM_REG_PATH, name, {
    type: typeof data === 'number' ? 'REG_DWORD' : 'REG_SZ',
    data,
  });
}

function wallpaperFitToStyle(fit: WallpaperFitMode): { style: string; tile: string } {
  switch (fit) {
    case 'fill':
      return { style: '10', tile: '0' };
    case 'fit':
      return { style: '6', tile: '0' };
    case 'tile':
      return { style: '0', tile: '1' };
    case 'center':
      return { style: '0', tile: '0' };
    case 'stretch':
    default:
      return { style: '2', tile: '0' };
  }
}

function styleToWallpaperFit(style: string, tile: string): WallpaperFitMode {
  if (tile === '1') return 'tile';
  if (style === '10') return 'fill';
  if (style === '6') return 'fit';
  if (style === '0') return 'center';
  return 'stretch';
}

function toDword(data: string | number): number {
  const n = typeof data === 'number' ? data : Number(data);
  if (!Number.isFinite(n)) return 0;
  return n >>> 0;
}

function getKeyInMap(hives: RegistryHiveMap, path: string): RegistryKeyNode | null {
  const parts = splitPath(path);
  if (parts.length === 0) return null;
  let cur: RegistryKeyNode | undefined = hives[parts[0]];
  for (let i = 1; i < parts.length; i++) {
    if (!cur) return null;
    cur = cur.subkeys[parts[i]];
  }
  return cur ?? null;
}

function cloneAndMutateKey(
  node: RegistryKeyNode,
  parts: string[],
  idx: number,
  mutator: (target: RegistryKeyNode) => RegistryKeyNode,
): RegistryKeyNode {
  if (idx >= parts.length) return mutator(node);
  const seg = parts[idx];
  const child = node.subkeys[seg] ?? emptyNode();
  return {
    ...node,
    subkeys: {
      ...node.subkeys,
      [seg]: cloneAndMutateKey(child, parts, idx + 1, mutator),
    },
  };
}

function setKeyValuePure(
  hives: RegistryHiveMap,
  rawPath: string,
  valueName: string,
  entry: RegistryValueEntry,
): RegistryHiveMap {
  const parts = splitPath(rawPath);
  if (parts.length === 0) return hives;
  const hive = parts[0];
  const root = hives[hive] ?? emptyNode();
  return {
    ...hives,
    [hive]: cloneAndMutateKey(root, parts, 1, (k) => ({
      ...k,
      values: { ...k.values, [valueName]: entry },
    })),
  };
}

function ensureKeyPure(hives: RegistryHiveMap, rawPath: string): RegistryHiveMap {
  const parts = splitPath(rawPath);
  if (parts.length === 0) return hives;
  const hive = parts[0];
  const root = hives[hive] ?? emptyNode();
  return {
    ...hives,
    [hive]: cloneAndMutateKey(root, parts, 1, (k) => k),
  };
}

function deleteValuePure(
  hives: RegistryHiveMap,
  rawPath: string,
  valueName: string,
): RegistryHiveMap {
  const parts = splitPath(rawPath);
  if (parts.length === 0 || !hives[parts[0]]) return hives;
  const existing = getKeyInMap(hives, rawPath);
  if (!existing || !(valueName in existing.values)) return hives;
  const hive = parts[0];
  return {
    ...hives,
    [hive]: cloneAndMutateKey(hives[hive], parts, 1, (k) => {
      const nextVals = { ...k.values };
      delete nextVals[valueName];
      return { ...k, values: nextVals };
    }),
  };
}

function deleteKeyPure(hives: RegistryHiveMap, rawPath: string): RegistryHiveMap {
  const parts = splitPath(rawPath);
  if (parts.length <= 1 || !hives[parts[0]]) return hives;
  const hive = parts[0];
  const parentParts = parts.slice(0, -1);
  const target = parts[parts.length - 1];
  return {
    ...hives,
    [hive]: cloneAndMutateKey(hives[hive], parentParts, 1, (k) => {
      if (!(target in k.subkeys)) return k;
      const nextSub = { ...k.subkeys };
      delete nextSub[target];
      return { ...k, subkeys: nextSub };
    }),
  };
}

const PERSONALIZE_PATH =
  'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize';
const DESKTOP_PATH = 'HKEY_CURRENT_USER\\Control Panel\\Desktop';
const WINDOW_METRICS_PATH = 'HKEY_CURRENT_USER\\Control Panel\\Desktop\\WindowMetrics';
const MOUSE_PATH = 'HKEY_CURRENT_USER\\Control Panel\\Mouse';
const ADVANCED_PATH =
  'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced';
const HIGH_CONTRAST_PATH =
  'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Accessibility\\HighContrast';
const WIN_NT_PATH =
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';

export const LIVE_OS_BINDINGS: LiveBindingInfo[] = [
  {
    id: 'apps-light-theme',
    keyPath: PERSONALIZE_PATH,
    valueName: 'AppsUseLightTheme',
    labelEn: 'Light / Dark Mode',
    labelFa: 'حالت روشن / تاریک سیستم',
    readLive: () => ({ type: 'REG_DWORD', data: Number(getKernelSimVal('DarkMode', 0)) === 1 ? 0 : 1 }),
    applyLive: (entry) => {
      const isLight = toDword(entry.data) !== 0;
      setKernelSimVal('DarkMode', isLight ? 0 : 1);
    },
  },
  {
    id: 'enable-transparency',
    keyPath: PERSONALIZE_PATH,
    valueName: 'EnableTransparency',
    labelEn: 'Aero / Mica Transparency',
    labelFa: 'شفافیت شیشه‌ای Aero / Mica',
    readLive: () => ({ type: 'REG_DWORD', data: Number(getKernelSimVal('EnableAeroGlass', 1)) ? 1 : 0 }),
    applyLive: (entry) => setKernelSimVal('EnableAeroGlass', toDword(entry.data) ? 1 : 0),
  },
  {
    id: 'color-prevalence',
    keyPath: PERSONALIZE_PATH,
    valueName: 'ColorPrevalence',
    labelEn: 'Accent Color on Taskbar',
    labelFa: 'اعمال رنگ اصلی روی تسکبار',
    readLive: () => ({ type: 'REG_DWORD', data: Number(getKernelSimVal('ColorPrevalence', 0)) ? 1 : 0 }),
    applyLive: (entry) => setKernelSimVal('ColorPrevalence', toDword(entry.data) ? 1 : 0),
  },
  {
    id: 'wallpaper-style',
    keyPath: DESKTOP_PATH,
    valueName: 'WallpaperStyle',
    labelEn: 'Wallpaper Fit Mode (0/2/6/10)',
    labelFa: 'حالت نمایش تصویر زمینه',
    readLive: () => ({
      type: 'REG_SZ',
      data: wallpaperFitToStyle(getSystemSettings().wallpaperFit).style,
    }),
    applyLive: (entry) => {
      const style = String(entry.data).trim();
      const tile = getSystemSettings().wallpaperFit === 'tile' ? '1' : '0';
      updateSystemSettings({ wallpaperFit: styleToWallpaperFit(style, style === '0' ? tile : '0') });
    },
  },
  {
    id: 'tile-wallpaper',
    keyPath: DESKTOP_PATH,
    valueName: 'TileWallpaper',
    labelEn: 'Tile Wallpaper (0/1)',
    labelFa: 'تکرار کاشی‌وار تصویر زمینه',
    readLive: () => ({
      type: 'REG_SZ',
      data: wallpaperFitToStyle(getSystemSettings().wallpaperFit).tile,
    }),
    applyLive: (entry) => {
      const tile = String(entry.data).trim() === '1' ? '1' : '0';
      const curFit = getSystemSettings().wallpaperFit;
      updateSystemSettings({
        wallpaperFit: tile === '1' ? 'tile' : curFit === 'tile' ? 'stretch' : curFit,
      });
    },
  },
  {
    id: 'screensave-active',
    keyPath: DESKTOP_PATH,
    valueName: 'ScreenSaveActive',
    labelEn: 'Screen Saver Enabled (0/1)',
    labelFa: 'فعال بودن محافظ صفحه',
    readLive: () => ({ type: 'REG_SZ', data: getSystemSettings().screenSaver === 'none' ? '0' : '1' }),
    applyLive: (entry) => {
      const active = String(entry.data).trim() !== '0';
      const cur = getSystemSettings().screenSaver;
      updateSystemSettings({
        screenSaver: active ? (cur === 'none' ? 'starfield' : cur) : 'none',
      });
    },
  },
  {
    id: 'menu-show-delay',
    keyPath: DESKTOP_PATH,
    valueName: 'MenuShowDelay',
    labelEn: 'Menu Popup Delay (ms)',
    labelFa: 'تاخیر نمایش منوها (میلی‌ثانیه)',
    readLive: () => ({ type: 'REG_SZ', data: String(getKernelSimVal('MenuShowDelay', '400')) }),
    applyLive: (entry) => setKernelSimVal('MenuShowDelay', String(entry.data).trim() || '400'),
  },
  {
    id: 'mouse-trails',
    keyPath: MOUSE_PATH,
    valueName: 'MouseTrails',
    labelEn: 'Pointer Trails (0 = Off, 2..10)',
    labelFa: 'ردپای نشانگر ماوس (۰ تا ۱۰)',
    readLive: () => {
      const st = useRealismStore.getState();
      return { type: 'REG_SZ', data: st.pointerTrailsEnabled ? String(st.pointerTrailLength) : '0' };
    },
    applyLive: (entry) => {
      const n = Math.max(0, Math.min(10, parseInt(String(entry.data), 10) || 0));
      const st = useRealismStore.getState();
      st.setPointerTrailsEnabled(n > 0);
      if (n >= 2) st.setPointerTrailLength(n);
    },
  },
  {
    id: 'swap-mouse-buttons',
    keyPath: MOUSE_PATH,
    valueName: 'SwapMouseButtons',
    labelEn: 'Swap Primary/Secondary Click',
    labelFa: 'جابه‌جایی کلیک چپ و راست',
    readLive: () => ({ type: 'REG_SZ', data: getSystemSettings().mouseSwapButtons ? '1' : '0' }),
    applyLive: (entry) => {
      updateSystemSettings({ mouseSwapButtons: String(entry.data).trim() === '1' });
    },
  },
  {
    id: 'show-hidden-files',
    keyPath: ADVANCED_PATH,
    valueName: 'Hidden',
    labelEn: 'Hidden Files (1=Show, 2=Hide)',
    labelFa: 'فایل‌های مخفی (۱ نمایش، ۲ پنهان)',
    readLive: () => ({ type: 'REG_DWORD', data: getSystemSettings().showHiddenFiles ? 1 : 2 }),
    applyLive: (entry) => {
      updateSystemSettings({ showHiddenFiles: toDword(entry.data) === 1 });
    },
  },
  {
    id: 'hide-file-ext',
    keyPath: ADVANCED_PATH,
    valueName: 'HideFileExt',
    labelEn: 'Hide File Extensions (0/1)',
    labelFa: 'پنهان کردن پسوند فایل‌ها',
    readLive: () => ({ type: 'REG_DWORD', data: getSystemSettings().showFileExtensions ? 0 : 1 }),
    applyLive: (entry) => {
      updateSystemSettings({ showFileExtensions: toDword(entry.data) === 0 });
    },
  },
  {
    id: 'clock-show-seconds',
    keyPath: ADVANCED_PATH,
    valueName: 'ShowSecondsInSystemClock',
    labelEn: 'Show Seconds in Taskbar Clock',
    labelFa: 'نمایش ثانیه در ساعت تسکبار',
    readLive: () => ({ type: 'REG_DWORD', data: getSystemSettings().clockShowSeconds ? 1 : 0 }),
    applyLive: (entry) => {
      const on = toDword(entry.data) !== 0;
      updateSystemSettings({ clockShowSeconds: on });
      setKernelSimVal('ShowClockSeconds', on ? 1 : 0);
    },
  },
  {
    id: 'taskbar-al',
    keyPath: ADVANCED_PATH,
    valueName: 'TaskbarAl',
    labelEn: 'Taskbar Alignment (0=Left, 1=Center)',
    labelFa: 'تراز تسکبار (۰ چپ، ۱ وسط)',
    readLive: () => ({
      type: 'REG_DWORD',
      data: getSystemSettings().taskbarAlignment === 'left' ? 0 : 1,
    }),
    applyLive: (entry) => {
      updateSystemSettings({ taskbarAlignment: toDword(entry.data) === 0 ? 'left' : 'center' });
    },
  },
  {
    id: 'taskbar-glom',
    keyPath: ADVANCED_PATH,
    valueName: 'TaskbarGlomLevel',
    labelEn: 'Taskbar Combine (0=Always, 1=Full, 2=Never)',
    labelFa: 'ترکیب دکمه‌های تسکبار (۰/۱/۲)',
    readLive: () => {
      const mode = getSystemSettings().taskbarCombineMode;
      return { type: 'REG_DWORD', data: mode === 'always' ? 0 : mode === 'whenFull' ? 1 : 2 };
    },
    applyLive: (entry) => {
      const n = toDword(entry.data);
      updateSystemSettings({
        taskbarCombineMode: n === 1 ? 'whenFull' : n === 2 ? 'never' : 'always',
      });
    },
  },
  {
    id: 'high-contrast',
    keyPath: HIGH_CONTRAST_PATH,
    valueName: 'HighContrast',
    labelEn: 'High Contrast Accessibility Mode',
    labelFa: 'حالت کنتراست بالای دسترس‌پذیری',
    readLive: () => ({ type: 'REG_DWORD', data: getSystemSettings().highContrast ? 1 : 0 }),
    applyLive: (entry) => {
      updateSystemSettings({ highContrast: toDword(entry.data) !== 0 });
    },
  },
  {
    id: 'reduced-motion',
    keyPath: WINDOW_METRICS_PATH,
    valueName: 'ReducedMotion',
    labelEn: 'Reduced Window Animations',
    labelFa: 'کاهش انیمیشن‌های سیستم',
    readLive: () => ({ type: 'REG_DWORD', data: getSystemSettings().reducedMotion ? 1 : 0 }),
    applyLive: (entry) => {
      updateSystemSettings({ reducedMotion: toDword(entry.data) !== 0 });
    },
  },
  {
    id: 'registered-owner',
    keyPath: WIN_NT_PATH,
    valueName: 'RegisteredOwner',
    labelEn: 'Registered Owner / User Name',
    labelFa: 'نام مالک ثبت‌شده سیستم',
    readLive: () => ({ type: 'REG_SZ', data: loadUserProfile().displayName }),
    applyLive: (entry) => {
      const name = String(entry.data).trim();
      if (name) saveUserProfile({ displayName: name });
    },
  },
];

const BINDING_LOOKUP = new Map<string, LiveBindingInfo>(
  LIVE_OS_BINDINGS.map((b) => [`${normalizePath(b.keyPath).toLowerCase()}::${b.valueName.toLowerCase()}`, b]),
);

export function findLiveBinding(keyPath: string, valueName: string): LiveBindingInfo | undefined {
  return BINDING_LOOKUP.get(`${normalizePath(keyPath).toLowerCase()}::${valueName.toLowerCase()}`);
}

export function isCriticalKey(rawPath: string): boolean {
  const norm = normalizePath(rawPath).toLowerCase();
  if (!norm.includes('\\')) return true; // Root hive itself
  return CRITICAL_KEY_PREFIXES.some((prefix) => {
    const p = prefix.toLowerCase();
    return norm === p || norm.startsWith(`${p}\\`);
  });
}

function buildSeedHives(): RegistryHiveMap {
  const era = useSystem.getState().era;
  const eraCfg = ERA_CONFIG[era];
  const hives: RegistryHiveMap = {
    HKEY_CLASSES_ROOT: {
      values: {},
      subkeys: {
        '.txt': {
          values: { '(Default)': { type: 'REG_SZ', data: 'txtfile' }, ContentType: { type: 'REG_SZ', data: 'text/plain' } },
          subkeys: {},
        },
        '.reg': {
          values: { '(Default)': { type: 'REG_SZ', data: 'regfile' }, ContentType: { type: 'REG_SZ', data: 'text/plain' } },
          subkeys: {},
        },
        '.rtf': {
          values: { '(Default)': { type: 'REG_SZ', data: 'rtffile' }, ContentType: { type: 'REG_SZ', data: 'application/rtf' } },
          subkeys: {},
        },
        '.wri': {
          values: { '(Default)': { type: 'REG_SZ', data: 'wrifile' } },
          subkeys: {},
        },
        '.bat': {
          values: { '(Default)': { type: 'REG_SZ', data: 'batfile' } },
          subkeys: {},
        },
        '.png': {
          values: { '(Default)': { type: 'REG_SZ', data: 'pngfile' }, ContentType: { type: 'REG_SZ', data: 'image/png' } },
          subkeys: {},
        },
        regfile: {
          values: { '(Default)': { type: 'REG_SZ', data: 'Registration Entries' } },
          subkeys: {
            shell: {
              values: {},
              subkeys: {
                open: {
                  values: { '(Default)': { type: 'REG_SZ', data: 'Merge' } },
                  subkeys: {
                    command: {
                      values: { '(Default)': { type: 'REG_EXPAND_SZ', data: '%SystemRoot%\\regedit.exe "%1"' } },
                      subkeys: {},
                    },
                  },
                },
              },
            },
          },
        },
        rtffile: {
          values: { '(Default)': { type: 'REG_SZ', data: 'Rich Text Format Document' } },
          subkeys: {
            shell: {
              values: {},
              subkeys: {
                open: {
                  values: { '(Default)': { type: 'REG_SZ', data: 'Open in WordPad' } },
                  subkeys: {
                    command: {
                      values: { '(Default)': { type: 'REG_EXPAND_SZ', data: '%ProgramFiles%\\WordPad\\wordpad.exe "%1"' } },
                      subkeys: {},
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    HKEY_CURRENT_USER: {
      values: {},
      subkeys: {
        'Control Panel': {
          values: {},
          subkeys: {
            Desktop: {
              values: {
                Wallpaper: { type: 'REG_SZ', data: 'C:\\Windows\\Web\\Wallpaper\\Museum\\default.svg' },
                WallpaperStyle: { type: 'REG_SZ', data: '2' },
                TileWallpaper: { type: 'REG_SZ', data: '0' },
                ScreenSaveActive: { type: 'REG_SZ', data: '1' },
                MenuShowDelay: { type: 'REG_SZ', data: '400' },
              },
              subkeys: {
                WindowMetrics: {
                  values: {
                    CaptionHeight: { type: 'REG_SZ', data: '-330' },
                    ReducedMotion: { type: 'REG_DWORD', data: 0 },
                  },
                  subkeys: {},
                },
              },
            },
            Mouse: {
              values: {
                MouseTrails: { type: 'REG_SZ', data: '0' },
                SwapMouseButtons: { type: 'REG_SZ', data: '0' },
                MouseSpeed: { type: 'REG_SZ', data: '1' },
                DoubleClickSpeed: { type: 'REG_SZ', data: '450' },
              },
              subkeys: {},
            },
          },
        },
        Software: {
          values: {},
          subkeys: {
            'Windows Museum': {
              values: {
                Brand: { type: 'REG_SZ', data: 'Windows Museum · Collector\'s Edition' },
                EditionTag: { type: 'REG_SZ', data: 'Phase 5D-1 Power-User Suite' },
                Creator: { type: 'REG_SZ', data: 'Hossein Eslami' },
                RepositoryHandle: { type: 'REG_SZ', data: 'RestES098' },
                TelemetryFlags: { type: 'REG_BINARY', data: '00 01 00 00 04 00 00 00' },
              },
              subkeys: {},
            },
            Microsoft: {
              values: {},
              subkeys: {
                Windows: {
                  values: {},
                  subkeys: {
                    CurrentVersion: {
                      values: {},
                      subkeys: {
                        Accessibility: {
                          values: {},
                          subkeys: {
                            HighContrast: {
                              values: { HighContrast: { type: 'REG_DWORD', data: 0 } },
                              subkeys: {},
                            },
                          },
                        },
                        Themes: {
                          values: {},
                          subkeys: {
                            Personalize: {
                              values: {
                                AppsUseLightTheme: { type: 'REG_DWORD', data: 1 },
                                SystemUsesLightTheme: { type: 'REG_DWORD', data: 1 },
                                EnableTransparency: { type: 'REG_DWORD', data: 1 },
                                ColorPrevalence: { type: 'REG_DWORD', data: 0 },
                              },
                              subkeys: {},
                            },
                          },
                        },
                        Explorer: {
                          values: {},
                          subkeys: {
                            Advanced: {
                              values: {
                                Hidden: { type: 'REG_DWORD', data: 2 },
                                HideFileExt: { type: 'REG_DWORD', data: 0 },
                                ShowSecondsInSystemClock: { type: 'REG_DWORD', data: 0 },
                                TaskbarAl: { type: 'REG_DWORD', data: 1 },
                                TaskbarGlomLevel: { type: 'REG_DWORD', data: 0 },
                                ShowTaskViewButton: { type: 'REG_DWORD', data: 1 },
                              },
                              subkeys: {},
                            },
                            RunMRU: {
                              values: {
                                a: { type: 'REG_SZ', data: 'regedit\\1' },
                                b: { type: 'REG_SZ', data: 'wordpad\\1' },
                                c: { type: 'REG_SZ', data: 'charmap\\1' },
                                MRUList: { type: 'REG_SZ', data: 'abc' },
                              },
                              subkeys: {},
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    HKEY_LOCAL_MACHINE: {
      values: {},
      subkeys: {
        HARDWARE: {
          values: {},
          subkeys: {
            DESCRIPTION: {
              values: {},
              subkeys: {
                System: {
                  values: {},
                  subkeys: {
                    CentralProcessor: {
                      values: {},
                      subkeys: {
                        '0': {
                          values: {
                            ProcessorNameString: {
                              type: 'REG_SZ',
                              data: 'Museum Virtual x86/x64 Core',
                            },
                            Identifier: { type: 'REG_SZ', data: 'Family 6 Model 183' },
                            '~MHz': { type: 'REG_DWORD', data: 4200 },
                          },
                          subkeys: {},
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        SOFTWARE: {
          values: {},
          subkeys: {
            Microsoft: {
              values: {},
              subkeys: {
                'Windows NT': {
                  values: {},
                  subkeys: {
                    CurrentVersion: {
                      values: {
                        ProductName: { type: 'REG_SZ', data: eraCfg.label },
                        CurrentVersion: { type: 'REG_SZ', data: eraCfg.versionText },
                        RegisteredOwner: { type: 'REG_SZ', data: loadUserProfile().displayName },
                        RegisteredOrganization: { type: 'REG_SZ', data: 'Windows Museum · Collector\'s Edition' },
                        SystemRoot: { type: 'REG_SZ', data: 'C:\\WINDOWS' },
                      },
                      subkeys: {},
                    },
                  },
                },
              },
            },
          },
        },
        SYSTEM: {
          values: {},
          subkeys: {
            CurrentControlSet: {
              values: {},
              subkeys: {
                Control: {
                  values: {},
                  subkeys: {
                    'Session Manager': {
                      values: {
                        BootExecute: { type: 'REG_SZ', data: 'autocheck autochk *' },
                        CriticalSectionTimeout: { type: 'REG_DWORD', data: 2592000 },
                        ProtectionMode: { type: 'REG_DWORD', data: 1 },
                        GlobalFlag: { type: 'REG_DWORD', data: 0 },
                      },
                      subkeys: {
                        Environment: {
                          values: {
                            OS: { type: 'REG_SZ', data: 'Windows_NT' },
                            Path: {
                              type: 'REG_EXPAND_SZ',
                              data: '%SystemRoot%\\system32;%SystemRoot%',
                            },
                          },
                          subkeys: {},
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    HKEY_USERS: {
      values: {},
      subkeys: {
        '.DEFAULT': {
          values: {},
          subkeys: {
            'Control Panel': {
              values: {},
              subkeys: {
                Desktop: {
                  values: {
                    MenuShowDelay: { type: 'REG_SZ', data: '400' },
                    ScreenSaveTimeOut: { type: 'REG_SZ', data: '300' },
                  },
                  subkeys: {},
                },
              },
            },
          },
        },
      },
    },
    HKEY_CURRENT_CONFIG: {
      values: {},
      subkeys: {
        System: {
          values: {},
          subkeys: {
            CurrentControlSet: {
              values: {},
              subkeys: {
                Control: {
                  values: {},
                  subkeys: {
                    VIDEO: {
                      values: {
                        'DefaultSettings.XResolution': { type: 'REG_DWORD', data: 1920 },
                        'DefaultSettings.YResolution': { type: 'REG_DWORD', data: 1080 },
                        'DefaultSettings.BitsPerPel': { type: 'REG_DWORD', data: 32 },
                      },
                      subkeys: {},
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  };
  return syncLiveValuesIntoMap(hives);
}

function syncLiveValuesIntoMap(hives: RegistryHiveMap): RegistryHiveMap {
  let next = hives;
  for (const binding of LIVE_OS_BINDINGS) {
    next = setKeyValuePure(next, binding.keyPath, binding.valueName, binding.readLive());
  }
  const eraCfg = ERA_CONFIG[useSystem.getState().era];
  next = setKeyValuePure(next, WIN_NT_PATH, 'ProductName', { type: 'REG_SZ', data: eraCfg.label });
  next = setKeyValuePure(next, WIN_NT_PATH, 'CurrentVersion', {
    type: 'REG_SZ',
    data: eraCfg.versionText,
  });
  return next;
}

let cachedSnapshot: RegistryStoreSnapshot | null = null;
const subscribers = new Set<() => void>();

function persistSnapshot(next: RegistryStoreSnapshot): void {
  cachedSnapshot = next;
  try {
    localStorage.setItem(REGEDIT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore storage quota errors */
  }
  subscribers.forEach((fn) => fn());
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REGEDIT_CHANGE_EVENT, { detail: { revision: next.revision } }));
  }
}

export function getRegistrySnapshot(): RegistryStoreSnapshot {
  if (cachedSnapshot) return cachedSnapshot;
  try {
    const raw = localStorage.getItem(REGEDIT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RegistryStoreSnapshot>;
      if (parsed.hives && typeof parsed.hives === 'object') {
        const mergedHives = { ...buildSeedHives(), ...parsed.hives };
        cachedSnapshot = {
          hives: syncLiveValuesIntoMap(mergedHives),
          favorites:
            Array.isArray(parsed.favorites) && parsed.favorites.length > 0
              ? parsed.favorites
              : DEFAULT_FAVORITES,
          lastModifiedAt: typeof parsed.lastModifiedAt === 'number' ? parsed.lastModifiedAt : Date.now(),
          revision: typeof parsed.revision === 'number' ? parsed.revision : 1,
        };
        return cachedSnapshot;
      }
    }
  } catch {
    /* ignore corrupted localStorage */
  }
  cachedSnapshot = {
    hives: buildSeedHives(),
    favorites: [...DEFAULT_FAVORITES],
    lastModifiedAt: Date.now(),
    revision: 1,
  };
  return cachedSnapshot;
}

export function syncRegistryFromLiveOs(): RegistryStoreSnapshot {
  const cur = getRegistrySnapshot();
  const next: RegistryStoreSnapshot = {
    ...cur,
    hives: syncLiveValuesIntoMap(cur.hives),
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  };
  persistSnapshot(next);
  return next;
}

export function getRegistryKey(rawPath: string): RegistryKeyNode | null {
  return getKeyInMap(getRegistrySnapshot().hives, rawPath);
}

export function createRegistryKey(parentPath: string, name: string): { ok: boolean; path?: string; error?: string } {
  const clean = name.trim().replace(/[\\/]/g, '');
  if (!clean) return { ok: false, error: 'Key name cannot be empty.' };
  const targetPath = `${normalizePath(parentPath)}\\${clean}`;
  const cur = getRegistrySnapshot();
  if (getKeyInMap(cur.hives, targetPath)) {
    return { ok: false, error: `Key "${clean}" already exists.` };
  }
  persistSnapshot({
    ...cur,
    hives: ensureKeyPure(cur.hives, targetPath),
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  });
  return { ok: true, path: targetPath };
}

export function deleteRegistryKey(rawPath: string): { ok: boolean; error?: string } {
  const norm = normalizePath(rawPath);
  const parts = splitPath(norm);
  if (parts.length <= 1) return { ok: false, error: 'Cannot delete a root hive.' };
  const cur = getRegistrySnapshot();
  persistSnapshot({
    ...cur,
    hives: deleteKeyPure(cur.hives, norm),
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  });
  return { ok: true };
}

export function renameRegistryKey(
  rawPath: string,
  newName: string,
): { ok: boolean; path?: string; error?: string } {
  const clean = newName.trim().replace(/[\\/]/g, '');
  const parts = splitPath(rawPath);
  if (parts.length <= 1) return { ok: false, error: 'Cannot rename a root hive.' };
  if (!clean) return { ok: false, error: 'Key name cannot be empty.' };
  const parentParts = parts.slice(0, -1);
  const oldName = parts[parts.length - 1];
  if (oldName === clean) return { ok: true, path: parts.join('\\') };
  const cur = getRegistrySnapshot();
  const parentNode = getKeyInMap(cur.hives, parentParts.join('\\'));
  if (!parentNode || !(oldName in parentNode.subkeys)) {
    return { ok: false, error: 'Key not found.' };
  }
  if (clean in parentNode.subkeys) {
    return { ok: false, error: `Key "${clean}" already exists.` };
  }
  const hive = parts[0];
  const nextHives: RegistryHiveMap = {
    ...cur.hives,
    [hive]: cloneAndMutateKey(cur.hives[hive], parentParts, 1, (k) => {
      const nextSub = { ...k.subkeys };
      nextSub[clean] = nextSub[oldName];
      delete nextSub[oldName];
      return { ...k, subkeys: nextSub };
    }),
  };
  persistSnapshot({
    ...cur,
    hives: nextHives,
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  });
  return { ok: true, path: [...parentParts, clean].join('\\') };
}

export function setRegistryValue(
  rawPath: string,
  valueName: string,
  entry: RegistryValueEntry,
): { ok: boolean; liveApplied: boolean; binding?: LiveBindingInfo } {
  const norm = normalizePath(rawPath);
  const cleanName = valueName.trim() || '(Default)';
  const normalizedEntry: RegistryValueEntry =
    entry.type === 'REG_DWORD'
      ? { type: 'REG_DWORD', data: toDword(entry.data) }
      : { type: entry.type, data: String(entry.data) };

  const cur = getRegistrySnapshot();
  let nextHives = setKeyValuePure(cur.hives, norm, cleanName, normalizedEntry);
  const binding = findLiveBinding(norm, cleanName);
  let liveApplied = false;
  if (binding) {
    binding.applyLive(normalizedEntry);
    liveApplied = true;
    completeQuest('q-regedit-live');
    nextHives = setKeyValuePure(nextHives, norm, cleanName, binding.readLive());
  }
  persistSnapshot({
    ...cur,
    hives: nextHives,
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  });
  return { ok: true, liveApplied, binding };
}

export function deleteRegistryValue(rawPath: string, valueName: string): { ok: boolean } {
  const norm = normalizePath(rawPath);
  const cur = getRegistrySnapshot();
  persistSnapshot({
    ...cur,
    hives: deleteValuePure(cur.hives, norm, valueName),
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  });
  return { ok: true };
}

export function renameRegistryValue(
  rawPath: string,
  oldName: string,
  newName: string,
): { ok: boolean; error?: string } {
  const norm = normalizePath(rawPath);
  const clean = newName.trim();
  if (!clean) return { ok: false, error: 'Value name cannot be empty.' };
  if (oldName === clean) return { ok: true };
  const cur = getRegistrySnapshot();
  const key = getKeyInMap(cur.hives, norm);
  if (!key || !(oldName in key.values)) return { ok: false, error: 'Value not found.' };
  if (clean in key.values) return { ok: false, error: 'A value with that name already exists.' };
  const parts = splitPath(norm);
  const hive = parts[0];
  const nextHives: RegistryHiveMap = {
    ...cur.hives,
    [hive]: cloneAndMutateKey(cur.hives[hive], parts, 1, (k) => {
      const nextVals = { ...k.values };
      nextVals[clean] = nextVals[oldName];
      delete nextVals[oldName];
      return { ...k, values: nextVals };
    }),
  };
  persistSnapshot({
    ...cur,
    hives: nextHives,
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  });
  return { ok: true };
}

export function searchRegistry(query: string, limit = 80): RegistrySearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: RegistrySearchHit[] = [];
  const walk = (node: RegistryKeyNode, path: string) => {
    if (hits.length >= limit) return;
    const seg = path.split('\\').pop() ?? path;
    if (seg.toLowerCase().includes(q)) {
      hits.push({ path, matchType: 'key', preview: path });
    }
    for (const [vName, vEntry] of Object.entries(node.values)) {
      if (hits.length >= limit) return;
      if (vName.toLowerCase().includes(q)) {
        hits.push({
          path,
          valueName: vName,
          matchType: 'value',
          preview: `${vName} = ${String(vEntry.data)}`,
        });
      } else if (String(vEntry.data).toLowerCase().includes(q)) {
        hits.push({
          path,
          valueName: vName,
          matchType: 'data',
          preview: `${vName} = ${String(vEntry.data)}`,
        });
      }
    }
    for (const [subName, subNode] of Object.entries(node.subkeys)) {
      walk(subNode, `${path}\\${subName}`);
    }
  };
  const hives = getRegistrySnapshot().hives;
  for (const hive of HIVE_ORDER) {
    if (hives[hive]) walk(hives[hive], hive);
  }
  return hits;
}

export function getRegistryFavorites(): RegistryFavorite[] {
  return getRegistrySnapshot().favorites;
}

export function addRegistryFavorite(path: string, label?: string): RegistryFavorite[] {
  const norm = normalizePath(path);
  const cur = getRegistrySnapshot();
  if (cur.favorites.some((f) => f.path.toLowerCase() === norm.toLowerCase())) {
    return cur.favorites;
  }
  const short = label?.trim() || norm.split('\\').slice(-2).join('\\') || norm;
  const fav: RegistryFavorite = {
    id: `fav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    labelEn: short,
    labelFa: short,
    path: norm,
  };
  const nextFavorites = [...cur.favorites, fav];
  persistSnapshot({
    ...cur,
    favorites: nextFavorites,
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  });
  return nextFavorites;
}

export function removeRegistryFavorite(id: string): void {
  const cur = getRegistrySnapshot();
  persistSnapshot({
    ...cur,
    favorites: cur.favorites.filter((f) => f.id !== id),
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  });
}

export function resetRegistryToDefaults(): void {
  const fresh: RegistryStoreSnapshot = {
    hives: buildSeedHives(),
    favorites: [...DEFAULT_FAVORITES],
    lastModifiedAt: Date.now(),
    revision: getRegistrySnapshot().revision + 1,
  };
  persistSnapshot(fresh);
}

// =========================================================================
// Pure TypeScript Windows Registry Editor Version 5.00 (.REG) Engine
// =========================================================================

function escapeRegString(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function unescapeRegString(val: string): string {
  let out = '';
  for (let i = 0; i < val.length; i++) {
    if (val[i] === '\\' && i + 1 < val.length) {
      const next = val[i + 1];
      if (next === '\\' || next === '"') {
        out += next;
        i++;
        continue;
      }
    }
    out += val[i];
  }
  return out;
}

function hexBytesFromBinaryString(raw: string): string {
  const tokens = raw
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((t) => t.replace(/^0x/i, '').padStart(2, '0').slice(-2).toLowerCase());
  return tokens.join(',');
}

function formatRegValueLine(name: string, entry: RegistryValueEntry): string {
  const left = name === '(Default)' ? '@' : `"${escapeRegString(name)}"`;
  if (entry.type === 'REG_DWORD') {
    const hex = toDword(entry.data).toString(16).padStart(8, '0').toLowerCase();
    return `${left}=dword:${hex}`;
  }
  if (entry.type === 'REG_BINARY') {
    return `${left}=hex:${hexBytesFromBinaryString(String(entry.data))}`;
  }
  if (entry.type === 'REG_EXPAND_SZ') {
    return `${left}="${escapeRegString(String(entry.data))}"`;
  }
  return `${left}="${escapeRegString(String(entry.data))}"`;
}

export function exportKeyToRegText(rawPath: string, includeSubkeys = true): string {
  const norm = normalizePath(rawPath);
  const startNode = getRegistryKey(norm);
  if (!startNode) return 'Windows Registry Editor Version 5.00\r\n';
  const lines: string[] = ['Windows Registry Editor Version 5.00', ''];
  const emit = (path: string, node: RegistryKeyNode) => {
    lines.push(`[${path}]`);
    for (const [vName, vEntry] of Object.entries(node.values)) {
      lines.push(formatRegValueLine(vName, vEntry));
    }
    lines.push('');
    if (includeSubkeys) {
      for (const [subName, subNode] of Object.entries(node.subkeys)) {
        emit(`${path}\\${subName}`, subNode);
      }
    }
  };
  emit(norm, startNode);
  return lines.join('\r\n');
}

export function parseRegText(text: string): { operations: ParsedRegOp[]; errors: string[] } {
  const operations: ParsedRegOp[] = [];
  const errors: string[] = [];
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  let currentKey = '';

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw || raw.startsWith(';')) continue;
    if (
      /^Windows Registry Editor Version 5\.00$/i.test(raw) ||
      /^REGEDIT4$/i.test(raw)
    ) {
      continue;
    }
    if (raw.startsWith('[') && raw.endsWith(']')) {
      const inner = raw.slice(1, -1).trim();
      if (inner.startsWith('-')) {
        const delPath = normalizePath(inner.slice(1));
        if (delPath) operations.push({ kind: 'delete-key', keyPath: delPath });
        currentKey = '';
      } else {
        const keyPath = normalizePath(inner);
        if (keyPath) {
          currentKey = keyPath;
          operations.push({ kind: 'create-key', keyPath });
        }
      }
      continue;
    }
    if (!currentKey) {
      errors.push(`Line ${i + 1}: Value found outside any [Key] section.`);
      continue;
    }

    let name = '';
    let rhs = '';
    if (raw.startsWith('@=')) {
      name = '(Default)';
      rhs = raw.slice(2).trim();
    } else if (raw.startsWith('"')) {
      // Find unescaped closing quote
      let closeIdx = -1;
      for (let j = 1; j < raw.length; j++) {
        if (raw[j] === '\\') {
          j++;
          continue;
        }
        if (raw[j] === '"') {
          closeIdx = j;
          break;
        }
      }
      if (closeIdx === -1) {
        errors.push(`Line ${i + 1}: Unterminated value name quote.`);
        continue;
      }
      name = unescapeRegString(raw.slice(1, closeIdx));
      const eqIdx = raw.indexOf('=', closeIdx + 1);
      if (eqIdx === -1) {
        errors.push(`Line ${i + 1}: Missing '=' operator.`);
        continue;
      }
      rhs = raw.slice(eqIdx + 1).trim();
    } else {
      errors.push(`Line ${i + 1}: Unrecognized syntax "${raw.slice(0, 40)}".`);
      continue;
    }

    if (rhs === '-') {
      operations.push({ kind: 'delete-value', keyPath: currentKey, valueName: name });
    } else if (/^dword:/i.test(rhs)) {
      const hex = rhs.slice(6).trim();
      const parsed = parseInt(hex, 16);
      if (!Number.isFinite(parsed)) {
        errors.push(`Line ${i + 1}: Invalid DWORD hex value "${hex}".`);
        continue;
      }
      operations.push({
        kind: 'set-value',
        keyPath: currentKey,
        valueName: name,
        value: { type: 'REG_DWORD', data: parsed >>> 0 },
      });
    } else if (/^hex:/i.test(rhs)) {
      const bytes = rhs
        .slice(4)
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((b) => b.toUpperCase())
        .join(' ');
      operations.push({
        kind: 'set-value',
        keyPath: currentKey,
        valueName: name,
        value: { type: 'REG_BINARY', data: bytes },
      });
    } else if (/^hex\(2\):/i.test(rhs)) {
      operations.push({
        kind: 'set-value',
        keyPath: currentKey,
        valueName: name,
        value: { type: 'REG_EXPAND_SZ', data: rhs.slice(7).trim() },
      });
    } else if (rhs.startsWith('"') && rhs.endsWith('"') && rhs.length >= 2) {
      operations.push({
        kind: 'set-value',
        keyPath: currentKey,
        valueName: name,
        value: { type: 'REG_SZ', data: unescapeRegString(rhs.slice(1, -1)) },
      });
    } else {
      errors.push(`Line ${i + 1}: Unsupported value literal "${rhs.slice(0, 40)}".`);
    }
  }

  return { operations, errors };
}

export function parseAndApplyRegText(text: string): {
  appliedKeys: number;
  appliedValues: number;
  deletedCount: number;
  liveAppliedCount: number;
  errors: string[];
} {
  const { operations, errors } = parseRegText(text);
  const cur = getRegistrySnapshot();
  let nextHives = cur.hives;
  let appliedKeys = 0;
  let appliedValues = 0;
  let deletedCount = 0;
  let liveAppliedCount = 0;

  for (const op of operations) {
    if (op.kind === 'create-key') {
      nextHives = ensureKeyPure(nextHives, op.keyPath);
      appliedKeys++;
    } else if (op.kind === 'delete-key') {
      if (!isCriticalKey(op.keyPath)) {
        nextHives = deleteKeyPure(nextHives, op.keyPath);
        deletedCount++;
      }
    } else if (op.kind === 'delete-value' && op.valueName) {
      nextHives = deleteValuePure(nextHives, op.keyPath, op.valueName);
      deletedCount++;
    } else if (op.kind === 'set-value' && op.valueName && op.value) {
      nextHives = setKeyValuePure(nextHives, op.keyPath, op.valueName, op.value);
      appliedValues++;
      const binding = findLiveBinding(op.keyPath, op.valueName);
      if (binding) {
        binding.applyLive(op.value);
        nextHives = setKeyValuePure(nextHives, op.keyPath, op.valueName, binding.readLive());
        liveAppliedCount++;
      }
    }
  }

  persistSnapshot({
    ...cur,
    hives: nextHives,
    lastModifiedAt: Date.now(),
    revision: cur.revision + 1,
  });

  return { appliedKeys, appliedValues, deletedCount, liveAppliedCount, errors };
}

export function requestRegMerge(req: RegMergeRequest): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<RegMergeRequest>(REG_MERGE_EVENT, { detail: req }));
}

function subscribe(cb: () => void): () => void {
  subscribers.add(cb);
  return () => {
    subscribers.delete(cb);
  };
}

export function useRegistryStore(): RegistryStoreSnapshot {
  return useSyncExternalStore(subscribe, getRegistrySnapshot, getRegistrySnapshot);
}
