import { APP_META } from './appMeta';
import { useRegistry } from './registry';
import { useSystem } from './system';
import { AppId, EraId, VFSNode } from './types';
import { VFS_IDS, getDriveD, resolvePath, useVFS } from './vfs';
import { useWindowManager } from './windowManager';

export function openNode(node: VFSNode): void {
  const wm = useWindowManager.getState();
  const sys = useSystem.getState();

  if (node.id === VFS_IDS.rootD) {
    const drive = getDriveD(sys.era);
    if (drive.drive.props?.empty) {
      void wm.showMessageBox({
        title: 'CD Drive (D:)',
        message: 'Please insert a disk into drive D:.',
        icon: 'info',
        buttons: ['OK'],
      });
      return;
    }
    wm.open('explorer', { folderId: VFS_IDS.rootD });
    return;
  }

  if (node.kind === 'folder' || node.kind === 'drive') {
    wm.open('explorer', { folderId: node.id });
    return;
  }

  if (node.fileType === 'exe') {
    const upgradeTo = node.props?.upgradeTo as EraId | undefined;
    if (upgradeTo) {
      wm.open('upgrade', { targetEra: upgradeTo });
      return;
    }
  }

  if (node.fileType === 'text') {
    wm.open('notepad', { fileId: node.id, title: `${node.name} - Notepad` });
    return;
  }

  if (node.fileType === 'image') {
    wm.open('paint', { fileId: node.id, title: `${node.name} - Paint` });
    return;
  }

  void wm.showMessageBox({
    title: node.name,
    message: 'This file is used by Windows and cannot be opened.',
    icon: 'warning',
    buttons: ['OK'],
  });
}

export function runCommand(rawInput: string): boolean {
  const trimmed = rawInput.trim();
  if (!trimmed) return false;

  const wm = useWindowManager.getState();
  const sys = useSystem.getState();
  const era = sys.era;
  const reg = useRegistry.getState();
  const lower = trimmed.toLowerCase();

  if (lower === 'bsod') {
    reg.pushRunMRU(trimmed);
    sys.triggerBSOD();
    return true;
  }

  if (lower === 'devmgmt.msc') {
    reg.pushRunMRU(trimmed);
    wm.open('controlpanel', { initialTab: 'devmgr' });
    return true;
  }

  if (lower === 'wei') {
    reg.pushRunMRU(trimmed);
    wm.open('controlpanel', { initialTab: 'wei' });
    return true;
  }

  for (const app of Object.values(APP_META)) {
    if (app.commands.some((cmd) => cmd.toLowerCase() === lower)) {
      wm.open(app.id as AppId);
      reg.pushRunMRU(trimmed);
      return true;
    }
  }

  // Try resolving as a VFS path
  const nodes = useVFS.getState().nodes;
  const resolved = resolvePath(nodes, trimmed, era);
  if (resolved) {
    openNode(resolved);
    reg.pushRunMRU(trimmed);
    return true;
  }

  const isLegacy = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
  const message = isLegacy
    ? `Cannot find the file '${trimmed}' (or one of its components). Make sure the path and filename are correct and that all required libraries are available.`
    : `Windows cannot find '${trimmed}'. Make sure you typed the name correctly, and then try again.`;

  void wm.showMessageBox({
    title: trimmed,
    message,
    icon: 'error',
    buttons: ['OK'],
  });
  return false;
}
