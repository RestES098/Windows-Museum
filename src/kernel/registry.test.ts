import { describe, expect, it } from 'vitest';
import {
  SIM_REG_PATH,
  createKey,
  deleteKey,
  deleteValue,
  getKey,
  getValue,
  renameValue,
  seedRegistry,
  setValue,
} from './registry';

describe('registry pure operations', () => {
  it('seeds defaults and reads values', () => {
    const tree = seedRegistry();
    expect(getValue(tree, SIM_REG_PATH, 'SoundVolume')?.data).toBe(70);
    expect(getValue(tree, SIM_REG_PATH, 'DesktopIconSize')?.data).toBe('medium');
  });

  it('creates intermediate keys on setValue and supports rename/delete', () => {
    let tree = seedRegistry();
    const customPath = 'HKEY_CURRENT_USER\\Software\\Custom\\Nested\\App';
    tree = setValue(tree, customPath, 'Flag', { type: 'REG_DWORD', data: 1 });
    expect(getValue(tree, customPath, 'Flag')?.data).toBe(1);

    tree = renameValue(tree, customPath, 'Flag', 'Enabled');
    expect(getValue(tree, customPath, 'Flag')).toBeNull();
    expect(getValue(tree, customPath, 'Enabled')?.data).toBe(1);

    tree = deleteValue(tree, customPath, 'Enabled');
    expect(getValue(tree, customPath, 'Enabled')).toBeNull();

    tree = createKey(tree, 'HKEY_CURRENT_USER\\Software\\Custom\\Extra');
    expect(getKey(tree, 'HKEY_CURRENT_USER\\Software\\Custom\\Extra')).not.toBeNull();

    tree = deleteKey(tree, 'HKEY_CURRENT_USER\\Software\\Custom\\Nested');
    expect(getKey(tree, customPath)).toBeNull();
  });
});
