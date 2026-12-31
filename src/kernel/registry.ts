import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ERA_CONFIG } from './eraConfig';
import { EraId } from './types';

export interface RegValue {
  type: 'REG_SZ' | 'REG_DWORD';
  data: string | number;
}

export interface RegKey {
  values: Record<string, RegValue>;
  subkeys: Record<string, RegKey>;
}

export type RegTree = Record<string, RegKey>;

function emptyKey(): RegKey {
  return { values: {}, subkeys: {} };
}

function splitPath(path: string): string[] {
  return path
    .split('\\')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getKey(tree: RegTree, path: string): RegKey | null {
  const parts = splitPath(path);
  if (parts.length === 0) return null;
  let cur: RegKey | undefined = tree[parts[0]];
  for (let i = 1; i < parts.length; i++) {
    if (!cur) return null;
    cur = cur.subkeys[parts[i]];
  }
  return cur ?? null;
}

export function getValue(
  tree: RegTree,
  path: string,
  name: string,
): RegValue | null {
  const key = getKey(tree, path);
  if (!key) return null;
  return key.values[name] ?? null;
}

function cloneSetKey(
  key: RegKey,
  parts: string[],
  idx: number,
  updater: (target: RegKey) => RegKey,
): RegKey {
  if (idx >= parts.length) {
    return updater(key);
  }
  const seg = parts[idx];
  const child = key.subkeys[seg] ?? emptyKey();
  return {
    ...key,
    subkeys: {
      ...key.subkeys,
      [seg]: cloneSetKey(child, parts, idx + 1, updater),
    },
  };
}

export function createKey(tree: RegTree, path: string): RegTree {
  const parts = splitPath(path);
  if (parts.length === 0) return tree;
  const hive = parts[0];
  const root = tree[hive] ?? emptyKey();
  return {
    ...tree,
    [hive]: cloneSetKey(root, parts, 1, (k) => k),
  };
}

export function setValue(
  tree: RegTree,
  path: string,
  name: string,
  value: RegValue,
): RegTree {
  const parts = splitPath(path);
  if (parts.length === 0) return tree;
  const hive = parts[0];
  const root = tree[hive] ?? emptyKey();
  return {
    ...tree,
    [hive]: cloneSetKey(root, parts, 1, (k) => ({
      ...k,
      values: { ...k.values, [name]: value },
    })),
  };
}

export function deleteValue(
  tree: RegTree,
  path: string,
  name: string,
): RegTree {
  const existing = getKey(tree, path);
  if (!existing || !(name in existing.values)) return tree;
  const parts = splitPath(path);
  const hive = parts[0];
  return {
    ...tree,
    [hive]: cloneSetKey(tree[hive], parts, 1, (k) => {
      const nextVals = { ...k.values };
      delete nextVals[name];
      return { ...k, values: nextVals };
    }),
  };
}

export function deleteKey(tree: RegTree, path: string): RegTree {
  const parts = splitPath(path);
  if (parts.length <= 1) return tree;
  const hive = parts[0];
  if (!tree[hive]) return tree;
  const parentParts = parts.slice(0, -1);
  const targetName = parts[parts.length - 1];
  return {
    ...tree,
    [hive]: cloneSetKey(tree[hive], parentParts, 1, (k) => {
      if (!(targetName in k.subkeys)) return k;
      const nextSub = { ...k.subkeys };
      delete nextSub[targetName];
      return { ...k, subkeys: nextSub };
    }),
  };
}

export function renameValue(
  tree: RegTree,
  path: string,
  oldName: string,
  newName: string,
): RegTree {
  const existing = getKey(tree, path);
  if (!existing || !(oldName in existing.values) || !newName.trim()) return tree;
  if (oldName === newName) return tree;
  const parts = splitPath(path);
  const hive = parts[0];
  return {
    ...tree,
    [hive]: cloneSetKey(tree[hive], parts, 1, (k) => {
      const nextVals = { ...k.values };
      nextVals[newName] = nextVals[oldName];
      delete nextVals[oldName];
      return { ...k, values: nextVals };
    }),
  };
}

export const SIM_REG_PATH = 'HKEY_CURRENT_USER\\Software\\WindowsSim';
export const RUN_MRU_PATH =
  'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\RunMRU';
export const NT_VERSION_PATH =
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';

export function eraRegPath(era: EraId): string {
  return `${SIM_REG_PATH}\\Eras\\${era}`;
}

export function seedRegistry(): RegTree {
  const eraKeys: Record<string, RegKey> = {};
  const defaultVariants: Record<EraId, string> = {
    '1.0': 'Default',
    '3.1': 'Windows Default',
    '95': 'Default',
    xp: 'Luna Blue',
    vista: 'Default',
    '7': 'Default',
    '8': 'Default',
    '10': 'Dark',
    '11': 'Light',
  };

  for (const era of Object.keys(defaultVariants) as EraId[]) {
    eraKeys[era] = {
      values: {
        ThemeVariant: { type: 'REG_SZ', data: defaultVariants[era] },
        ActiveWallpaper: { type: 'REG_SZ', data: 'default' },
      },
      subkeys: {},
    };
  }

  return {
    HKEY_CLASSES_ROOT: emptyKey(),
    HKEY_CURRENT_USER: {
      values: {},
      subkeys: {
        Software: {
          values: {},
          subkeys: {
            WindowsSim: {
              values: {
                EnableAeroGlass: { type: 'REG_DWORD', data: 1 },
                ShowClockSeconds: { type: 'REG_DWORD', data: 0 },
                CRTBezel: { type: 'REG_DWORD', data: 0 },
                CRTCurvature: { type: 'REG_DWORD', data: 1 },
                CRTScanlines: { type: 'REG_DWORD', data: 1 },
                DarkMode: { type: 'REG_DWORD', data: 0 },
                UACPrompt: { type: 'REG_DWORD', data: 1 },
                SoundVolume: { type: 'REG_DWORD', data: 70 },
                Muted: { type: 'REG_DWORD', data: 0 },
                EnableClippy: { type: 'REG_DWORD', data: 0 },
                FreezeTrailMode: { type: 'REG_DWORD', data: 0 },
                HDDSeekSounds: { type: 'REG_DWORD', data: 0 },
                DesktopIconSize: { type: 'REG_SZ', data: 'medium' },
                AutoArrange: { type: 'REG_DWORD', data: 0 },
                NightLight: { type: 'REG_DWORD', data: 0 },
                ScreenBrightness: { type: 'REG_DWORD', data: 100 },
                ShowGadgets: { type: 'REG_DWORD', data: 1 },
                FocusAssist: { type: 'REG_DWORD', data: 0 },
                AirplaneMode: { type: 'REG_DWORD', data: 0 },
              },
              subkeys: {
                Eras: {
                  values: {},
                  subkeys: eraKeys,
                },
              },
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
                        Explorer: {
                          values: {},
                          subkeys: {
                            RunMRU: {
                              values: {
                                MRUList: { type: 'REG_SZ', data: '' },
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
        SOFTWARE: {
          values: {},
          subkeys: {
            'Microsoft': {
              values: {},
              subkeys: {
                'Windows NT': {
                  values: {},
                  subkeys: {
                    CurrentVersion: {
                      values: {
                        ProductName: { type: 'REG_SZ', data: ERA_CONFIG['95'].label },
                        CurrentVersion: { type: 'REG_SZ', data: ERA_CONFIG['95'].versionText },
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
    HKEY_USERS: emptyKey(),
    HKEY_CURRENT_CONFIG: emptyKey(),
  };
}

interface RegistryStore {
  tree: RegTree;
  setRegValue: (path: string, name: string, value: RegValue) => void;
  deleteRegValue: (path: string, name: string) => void;
  createRegKey: (path: string) => void;
  deleteRegKey: (path: string) => void;
  renameRegValue: (path: string, oldName: string, newName: string) => void;
  pushRunMRU: (cmd: string) => void;
  getRunMRU: () => string[];
  syncEraMetadata: (era: EraId) => void;
}

export const useRegistry = create<RegistryStore>()(
  persist(
    (set, get) => ({
      tree: seedRegistry(),
      setRegValue: (path, name, value) =>
        set((state) => ({ tree: setValue(state.tree, path, name, value) })),
      deleteRegValue: (path, name) =>
        set((state) => ({ tree: deleteValue(state.tree, path, name) })),
      createRegKey: (path) =>
        set((state) => ({ tree: createKey(state.tree, path) })),
      deleteRegKey: (path) =>
        set((state) => ({ tree: deleteKey(state.tree, path) })),
      renameRegValue: (path, oldName, newName) =>
        set((state) => ({ tree: renameValue(state.tree, path, oldName, newName) })),
      pushRunMRU: (cmd) => {
        const trimmed = cmd.trim();
        if (!trimmed) return;
        const current = get().getRunMRU().filter((c) => c.toLowerCase() !== trimmed.toLowerCase());
        const nextList = [trimmed, ...current].slice(0, 10);
        const letters = 'abcdefghij';
        let nextTree = get().tree;
        for (let i = 0; i < letters.length; i++) {
          const ch = letters[i];
          if (i < nextList.length) {
            nextTree = setValue(nextTree, RUN_MRU_PATH, ch, {
              type: 'REG_SZ',
              data: nextList[i],
            });
          } else {
            nextTree = deleteValue(nextTree, RUN_MRU_PATH, ch);
          }
        }
        nextTree = setValue(nextTree, RUN_MRU_PATH, 'MRUList', {
          type: 'REG_SZ',
          data: letters.slice(0, nextList.length),
        });
        set({ tree: nextTree });
      },
      getRunMRU: () => {
        const key = getKey(get().tree, RUN_MRU_PATH);
        if (!key) return [];
        const order = String(key.values.MRUList?.data ?? '');
        const items: string[] = [];
        for (const ch of order) {
          const val = key.values[ch]?.data;
          if (typeof val === 'string' && val) items.push(val);
        }
        return items;
      },
      syncEraMetadata: (era) => {
        const cfg = ERA_CONFIG[era];
        set((state) => {
          let next = setValue(state.tree, NT_VERSION_PATH, 'ProductName', {
            type: 'REG_SZ',
            data: cfg.label,
          });
          next = setValue(next, NT_VERSION_PATH, 'CurrentVersion', {
            type: 'REG_SZ',
            data: cfg.versionText,
          });
          return { tree: next };
        });
      },
    }),
    {
      name: 'winsim-registry',
      version: 1,
    },
  ),
);

export function useSimSetting<T extends string | number>(
  name: string,
  fallback: T,
): [T, (next: T) => void] {
  const val = useRegistry((s) => getValue(s.tree, SIM_REG_PATH, name)?.data);
  const setRegValue = useRegistry((s) => s.setRegValue);
  const resolved = (val === undefined ? fallback : val) as T;
  const setter = (next: T) => {
    setRegValue(SIM_REG_PATH, name, {
      type: typeof next === 'number' ? 'REG_DWORD' : 'REG_SZ',
      data: next,
    });
  };
  return [resolved, setter];
}

export function useEraSetting(
  era: EraId,
  name: string,
  fallback = 'default',
): [string, (next: string) => void] {
  const path = eraRegPath(era);
  const val = useRegistry((s) => getValue(s.tree, path, name)?.data);
  const setRegValue = useRegistry((s) => s.setRegValue);
  const resolved = typeof val === 'string' ? val : fallback;
  const setter = (next: string) => {
    setRegValue(path, name, { type: 'REG_SZ', data: next });
  };
  return [resolved, setter];
}
