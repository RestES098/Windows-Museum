import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { soundEngine } from '../audio/soundEngine';
import { ERA_CONFIG, nextEra } from './eraConfig';
import { SIM_REG_PATH, getValue, useRegistry } from './registry';
import { EraId, VFSFileType, VFSNode } from './types';
import { uid } from './uid';

export const VFS_IDS = {
  computer: 'computer',
  rootC: 'root-c',
  rootD: 'root-d',
  desktop: 'desktop',
  documents: 'documents',
  pictures: 'pictures',
  system32: 'system32',
  recycle: 'recycle',
} as const;

const INVALID_FILENAME_RE = /[\\/:*?"<>|]/;

export function isValidFilename(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed || trimmed === '.' || trimmed === '..') return false;
  return !INVALID_FILENAME_RE.test(trimmed);
}

export function toDos83(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'NONAME';
  const dotIdx = trimmed.lastIndexOf('.');
  const rawBase = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed;
  const rawExt = dotIdx > 0 ? trimmed.slice(dotIdx + 1) : '';
  const cleanBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase();
  const cleanExt = rawExt.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const lossy =
    cleanBase.length !== rawBase.length ||
    cleanExt.length !== rawExt.length ||
    cleanExt.length > 3;

  let base = cleanBase || 'FILE';
  const ext = cleanExt.slice(0, 3);
  if (lossy || base.length > 8) {
    base = base.slice(0, 6) + '~1';
  }
  return ext ? `${base}.${ext}` : base;
}

export function seedVFS(now = 1700000000000): Record<string, VFSNode> {
  return {
    [VFS_IDS.rootC]: {
      id: VFS_IDS.rootC,
      name: 'C:',
      kind: 'drive',
      parentId: null,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    [VFS_IDS.desktop]: {
      id: VFS_IDS.desktop,
      name: 'Desktop',
      kind: 'folder',
      parentId: VFS_IDS.rootC,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    [VFS_IDS.documents]: {
      id: VFS_IDS.documents,
      name: 'My Documents',
      kind: 'folder',
      parentId: VFS_IDS.rootC,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    [VFS_IDS.pictures]: {
      id: VFS_IDS.pictures,
      name: 'Pictures',
      kind: 'folder',
      parentId: VFS_IDS.rootC,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    [VFS_IDS.system32]: {
      id: VFS_IDS.system32,
      name: 'System32',
      kind: 'folder',
      parentId: VFS_IDS.rootC,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    [VFS_IDS.recycle]: {
      id: VFS_IDS.recycle,
      name: 'Recycle Bin',
      kind: 'folder',
      parentId: VFS_IDS.rootC,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    'seed-autoexec': {
      id: 'seed-autoexec',
      name: 'AUTOEXEC.BAT',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.rootC,
      content: '@ECHO OFF\r\nPROMPT $P$G\r\nPATH C:\\SYSTEM32\r\nSET TEMP=C:\\TEMP\r\n',
      createdAt: now,
      modifiedAt: now,
    },
    'seed-configsys': {
      id: 'seed-configsys',
      name: 'CONFIG.SYS',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.rootC,
      content: 'FILES=40\r\nBUFFERS=20\r\nDEVICE=C:\\SYSTEM32\\HIMEM.SYS\r\n',
      createdAt: now,
      modifiedAt: now,
    },
    'seed-readme': {
      id: 'seed-readme',
      name: 'Read Me.txt',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.desktop,
      content: [
        'Welcome to the Windows OS Evolution Simulator!',
        '',
        'Files you create, edit, or delete here persist across every Windows era from 1985 to present.',
        '',
        'Keyboard Shortcuts:',
        '  - Alt + Tab  (or Alt + ` in browser): Switch open windows',
        '  - Ctrl + R   (or Ctrl + Alt + R): Open Run dialog',
        '  - Ctrl + Shift + T (or Ctrl + Alt + H): Toggle Chrono-Hypervisor Dock',
        '  - F2: Rename selected icon   |   Delete: Move to Recycle Bin',
        '  - Ctrl + S: Save in Notepad  |   F5: Insert Time/Date in Notepad',
        '',
        'Tip: Open My Computer -> D:\\ to run SETUP.EXE and upgrade to the next era!',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-letter': {
      id: 'seed-letter',
      name: 'Letter to Bill.txt',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.documents,
      content: [
        'August 24, 1995',
        '',
        'Dear Bill,',
        'Just installed Windows 95. The new Start button and Taskbar are a revelation!',
        'Can hardly wait to see what Windows looks like 30 years from now.',
        '',
        'Best,',
        'A Time Traveler',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-winini': {
      id: 'seed-winini',
      name: 'WIN.INI',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.system32,
      content: '[windows]\r\nload=\r\nrun=\r\nBorderWidth=3\r\n[Desktop]\r\nWallpaper=(None)\r\n',
      createdAt: now,
      modifiedAt: now,
    },
    'seed-systemini': {
      id: 'seed-systemini',
      name: 'SYSTEM.INI',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.system32,
      content: '[boot]\r\nshell=explorer.exe\r\ndisplay.drv=vga.drv\r\n[386Enh]\r\nPaging=on\r\n',
      createdAt: now,
      modifiedAt: now,
    },
    'seed-kernel32': {
      id: 'seed-kernel32',
      name: 'KERNEL32.DLL',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_IDS.system32,
      content: 'MZ\x90\x00\x03\x00\x00\x00Windows 32-bit Kernel Dynamic Link Library',
      createdAt: now,
      modifiedAt: now,
    },
  };
}

export function getDisplayName(node: VFSNode, era: EraId): string {
  const cfg = ERA_CONFIG[era];
  if (node.id === VFS_IDS.desktop) return cfg.folderAliases.desktop.split('\\').pop() ?? 'Desktop';
  if (node.id === VFS_IDS.documents) return cfg.folderAliases.documents.split('\\').pop() ?? 'My Documents';
  if (node.id === VFS_IDS.pictures) return cfg.folderAliases.pictures.split('\\').pop() ?? 'Pictures';
  if (node.id === VFS_IDS.recycle) return cfg.folderAliases.recycle;
  if (node.id === VFS_IDS.system32) return cfg.dos83 ? 'SYSTEM32' : 'System32';
  if (node.id === VFS_IDS.rootC) return 'Local Disk (C:)';
  if (cfg.dos83 && node.kind !== 'drive') return toDos83(node.name);
  return node.name;
}

const ERA_SETUP_CODES: Record<EraId, { cdLabel: string; exeName: string }> = {
  '1.0': { cdLabel: 'WIN10_CD', exeName: 'WIN10_SETUP.EXE' },
  '3.1': { cdLabel: 'WIN31_CD', exeName: 'WIN31_SETUP.EXE' },
  '95': { cdLabel: 'WIN95_CD', exeName: 'WIN95_SETUP.EXE' },
  xp: { cdLabel: 'WINXP_CD', exeName: 'WINXP_SETUP.EXE' },
  vista: { cdLabel: 'VISTA_CD', exeName: 'VISTA_SETUP.EXE' },
  '7': { cdLabel: 'WIN7_CD', exeName: 'WIN7_SETUP.EXE' },
  '8': { cdLabel: 'WIN8_CD', exeName: 'WIN8_SETUP.EXE' },
  '10': { cdLabel: 'WIN10_CD', exeName: 'WIN10_SETUP.EXE' },
  '11': { cdLabel: 'WIN11_CD', exeName: 'WIN11_SETUP.EXE' },
};

export function getDriveD(era: EraId): { drive: VFSNode; children: VFSNode[] } {
  const next = nextEra(era);
  const now = 1700000000000;
  if (!next) {
    return {
      drive: {
        id: VFS_IDS.rootD,
        name: 'CD Drive (D:)',
        kind: 'drive',
        parentId: null,
        createdAt: now,
        modifiedAt: now,
        systemFolder: true,
        props: { empty: true },
      },
      children: [],
    };
  }
  const nextCfg = ERA_CONFIG[next];
  const meta = ERA_SETUP_CODES[next];
  return {
    drive: {
      id: VFS_IDS.rootD,
      name: `${meta.cdLabel} (D:)`,
      kind: 'drive',
      parentId: null,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
      props: { upgradeTo: next },
    },
    children: [
      {
        id: 'd-setup-exe',
        name: 'SETUP.EXE',
        kind: 'file',
        fileType: 'exe',
        parentId: VFS_IDS.rootD,
        createdAt: now,
        modifiedAt: now,
        props: { upgradeTo: next },
      },
      {
        id: 'd-era-setup-exe',
        name: meta.exeName,
        kind: 'file',
        fileType: 'exe',
        parentId: VFS_IDS.rootD,
        createdAt: now,
        modifiedAt: now,
        props: { upgradeTo: next },
      },
      {
        id: 'd-readme',
        name: 'README.TXT',
        kind: 'file',
        fileType: 'text',
        parentId: VFS_IDS.rootD,
        content: [
          `${nextCfg.label} (${nextCfg.year}) Installation Media`,
          `Release: ${nextCfg.versionText}`,
          '',
          `Run SETUP.EXE or ${meta.exeName} to upgrade this computer to ${nextCfg.label}.`,
          'All files in C:\\ will be preserved during the temporal upgrade.',
        ].join('\r\n'),
        createdAt: now,
        modifiedAt: now,
      },
    ],
  };
}

export function getChildren(
  nodes: Record<string, VFSNode>,
  parentId: string,
  era: EraId,
): VFSNode[] {
  if (parentId === VFS_IDS.rootD) {
    return getDriveD(era).children;
  }
  return Object.values(nodes)
    .filter((n) => n.parentId === parentId)
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
}

export function getPath(
  nodes: Record<string, VFSNode>,
  id: string,
  era: EraId,
): string {
  if (id === VFS_IDS.computer) return ERA_CONFIG[era].folderAliases.computer;
  if (id === VFS_IDS.rootD) return 'D:\\';
  if (id.startsWith('d-')) {
    const item = getDriveD(era).children.find((c) => c.id === id);
    return item ? `D:\\${item.name}` : 'D:\\';
  }
  const node = nodes[id];
  if (!node) return 'C:\\';
  if (id === VFS_IDS.rootC) return 'C:\\';
  if (id === VFS_IDS.recycle) return ERA_CONFIG[era].folderAliases.recycle;

  const cfg = ERA_CONFIG[era];
  if (id === VFS_IDS.desktop) return `C:\\${cfg.folderAliases.desktop}`;
  if (id === VFS_IDS.documents) return `C:\\${cfg.folderAliases.documents}`;
  if (id === VFS_IDS.pictures) return `C:\\${cfg.folderAliases.pictures}`;

  const parts: string[] = [];
  let cur: VFSNode | undefined = node;
  const seen = new Set<string>();
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    if (cur.id === VFS_IDS.rootC) {
      parts.unshift('C:');
      break;
    }
    if (cur.id === VFS_IDS.desktop) {
      parts.unshift(cfg.folderAliases.desktop);
      parts.unshift('C:');
      break;
    }
    if (cur.id === VFS_IDS.documents) {
      parts.unshift(cfg.folderAliases.documents);
      parts.unshift('C:');
      break;
    }
    if (cur.id === VFS_IDS.pictures) {
      parts.unshift(cfg.folderAliases.pictures);
      parts.unshift('C:');
      break;
    }
    parts.unshift(cfg.dos83 ? toDos83(cur.name) : cur.name);
    cur = cur.parentId ? nodes[cur.parentId] : undefined;
  }
  return parts.join('\\') || 'C:\\';
}

export function resolvePath(
  nodes: Record<string, VFSNode>,
  rawPath: string,
  era: EraId,
): VFSNode | null {
  const cleaned = rawPath.trim().replace(/\//g, '\\').replace(/\\+$/, '');
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();

  const cfg = ERA_CONFIG[era];
  if (lower === cfg.folderAliases.computer.toLowerCase() || lower === 'my computer' || lower === 'this pc') {
    return {
      id: VFS_IDS.computer,
      name: cfg.folderAliases.computer,
      kind: 'folder',
      parentId: null,
      createdAt: 0,
      modifiedAt: 0,
      systemFolder: true,
    };
  }

  if (lower === 'd:' || lower === 'd') {
    return getDriveD(era).drive;
  }
  if (lower.startsWith('d:\\')) {
    const rel = lower.slice(3);
    const dChildren = getDriveD(era).children;
    const hit = dChildren.find((c) => c.name.toLowerCase() === rel);
    return hit ?? null;
  }

  if (lower === 'c:' || lower === 'c') {
    return nodes[VFS_IDS.rootC] ?? null;
  }
  if (lower === cfg.folderAliases.recycle.toLowerCase() || lower === 'recycle bin') {
    return nodes[VFS_IDS.recycle] ?? null;
  }

  // Check alias prefixes on C:\
  const aliasPairs: Array<[string, string]> = [
    [`c:\\${cfg.folderAliases.desktop.toLowerCase()}`, VFS_IDS.desktop],
    [`c:\\${cfg.folderAliases.documents.toLowerCase()}`, VFS_IDS.documents],
    [`c:\\${cfg.folderAliases.pictures.toLowerCase()}`, VFS_IDS.pictures],
  ];

  let startNodeId: string = VFS_IDS.rootC;
  let rest = '';

  if (lower.startsWith('c:\\')) {
    let matchedAlias = false;
    for (const [prefix, targetId] of aliasPairs) {
      if (lower === prefix) {
        return nodes[targetId] ?? null;
      }
      if (lower.startsWith(prefix + '\\')) {
        startNodeId = targetId;
        rest = cleaned.slice(prefix.length + 1);
        matchedAlias = true;
        break;
      }
    }
    if (!matchedAlias) {
      rest = cleaned.slice(3);
    }
  } else {
    rest = cleaned;
  }

  if (!rest) return nodes[startNodeId] ?? null;
  const segments = rest.split('\\').filter(Boolean);
  let curId = startNodeId;

  for (const seg of segments) {
    const segLower = seg.toLowerCase();
    const children = Object.values(nodes).filter((n) => n.parentId === curId);
    const hit = children.find(
      (c) =>
        c.name.toLowerCase() === segLower ||
        toDos83(c.name).toLowerCase() === segLower ||
        getDisplayName(c, era).toLowerCase() === segLower,
    );
    if (!hit) return null;
    curId = hit.id;
  }

  return nodes[curId] ?? null;
}

export function uniqueName(
  nodes: Record<string, VFSNode>,
  parentId: string | null,
  desired: string,
  excludeId?: string,
): string {
  const siblings = Object.values(nodes).filter(
    (n) => n.parentId === parentId && n.id !== excludeId,
  );
  const exists = (candidate: string) =>
    siblings.some((s) => s.name.toLowerCase() === candidate.toLowerCase());

  if (!exists(desired)) return desired;

  const dotIdx = desired.lastIndexOf('.');
  const hasExt = dotIdx > 0;
  const base = hasExt ? desired.slice(0, dotIdx) : desired;
  const ext = hasExt ? desired.slice(dotIdx) : '';

  let idx = 2;
  while (idx < 1000) {
    const candidate = `${base} (${idx})${ext}`;
    if (!exists(candidate)) return candidate;
    idx++;
  }
  return `${base} (${Date.now()})${ext}`;
}

export function createNode(
  nodes: Record<string, VFSNode>,
  input: {
    parentId: string;
    name: string;
    kind: 'folder' | 'file';
    fileType?: VFSFileType;
    content?: string;
  },
  now = Date.now(),
): { nodes: Record<string, VFSNode>; node: VFSNode } {
  const safeName = uniqueName(nodes, input.parentId, input.name.trim());
  const node: VFSNode = {
    id: uid(input.kind === 'folder' ? 'dir' : 'file'),
    name: safeName,
    kind: input.kind,
    fileType: input.kind === 'file' ? (input.fileType ?? 'text') : undefined,
    parentId: input.parentId,
    content: input.kind === 'file' ? (input.content ?? '') : undefined,
    createdAt: now,
    modifiedAt: now,
  };
  return {
    nodes: { ...nodes, [node.id]: node },
    node,
  };
}

export function renameNode(
  nodes: Record<string, VFSNode>,
  id: string,
  newName: string,
  now = Date.now(),
): { nodes: Record<string, VFSNode>; error?: string } {
  const target = nodes[id];
  if (!target) return { nodes, error: 'Item not found.' };
  if (target.systemFolder) return { nodes, error: 'Cannot rename a system folder.' };

  const trimmed = newName.trim();
  if (!isValidFilename(trimmed)) {
    return {
      nodes,
      error: 'A file name cannot contain any of the following characters: \\ / : * ? " < > |',
    };
  }

  const duplicate = Object.values(nodes).some(
    (n) =>
      n.id !== id &&
      n.parentId === target.parentId &&
      n.name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (duplicate) {
    return {
      nodes,
      error: `Cannot rename ${target.name}: A file with the name you specified already exists. Specify a different file name.`,
    };
  }

  return {
    nodes: {
      ...nodes,
      [id]: { ...target, name: trimmed, modifiedAt: now },
    },
  };
}

function isDescendant(
  nodes: Record<string, VFSNode>,
  potentialDescendantId: string,
  ancestorId: string,
): boolean {
  let cur: VFSNode | undefined = nodes[potentialDescendantId];
  const seen = new Set<string>();
  while (cur && !seen.has(cur.id)) {
    if (cur.id === ancestorId) return true;
    seen.add(cur.id);
    cur = cur.parentId ? nodes[cur.parentId] : undefined;
  }
  return false;
}

export function moveNode(
  nodes: Record<string, VFSNode>,
  id: string,
  targetParentId: string,
  now = Date.now(),
): { nodes: Record<string, VFSNode>; error?: string } {
  const node = nodes[id];
  const targetParent = nodes[targetParentId];
  if (!node || !targetParent) return { nodes, error: 'Source or destination not found.' };
  if (node.systemFolder) return { nodes, error: 'Cannot move a system folder.' };
  if (targetParent.kind === 'file') return { nodes, error: 'Destination is not a folder.' };
  if (id === targetParentId || isDescendant(nodes, targetParentId, id)) {
    return { nodes, error: 'Cannot move a folder into itself or a subfolder.' };
  }
  if (targetParentId === VFS_IDS.recycle) {
    return { nodes: recycleNode(nodes, id, now) };
  }
  if (node.parentId === targetParentId) return { nodes };

  const nextName = uniqueName(nodes, targetParentId, node.name, id);
  return {
    nodes: {
      ...nodes,
      [id]: {
        ...node,
        parentId: targetParentId,
        name: nextName,
        deletedFrom: undefined,
        deletedAt: undefined,
        modifiedAt: now,
      },
    },
  };
}

export function recycleNode(
  nodes: Record<string, VFSNode>,
  id: string,
  now = Date.now(),
): Record<string, VFSNode> {
  const target = nodes[id];
  if (!target || target.systemFolder || target.parentId === VFS_IDS.recycle) {
    return nodes;
  }
  return {
    ...nodes,
    [id]: {
      ...target,
      deletedFrom: target.parentId ?? VFS_IDS.desktop,
      deletedAt: now,
      parentId: VFS_IDS.recycle,
      modifiedAt: now,
    },
  };
}

export function restoreNode(
  nodes: Record<string, VFSNode>,
  id: string,
  now = Date.now(),
): Record<string, VFSNode> {
  const target = nodes[id];
  if (!target || target.parentId !== VFS_IDS.recycle) return nodes;

  const originalParent =
    target.deletedFrom && nodes[target.deletedFrom] && nodes[target.deletedFrom].kind !== 'file'
      ? target.deletedFrom
      : VFS_IDS.desktop;

  const restoredName = uniqueName(nodes, originalParent, target.name, id);
  return {
    ...nodes,
    [id]: {
      ...target,
      parentId: originalParent,
      name: restoredName,
      deletedFrom: undefined,
      deletedAt: undefined,
      modifiedAt: now,
    },
  };
}

export function deleteForever(
  nodes: Record<string, VFSNode>,
  id: string,
): Record<string, VFSNode> {
  const target = nodes[id];
  if (!target || target.systemFolder) return nodes;

  const toDelete = new Set<string>();
  const collect = (curId: string) => {
    toDelete.add(curId);
    for (const child of Object.values(nodes)) {
      if (child.parentId === curId) collect(child.id);
    }
  };
  collect(id);

  const next: Record<string, VFSNode> = {};
  for (const [k, v] of Object.entries(nodes)) {
    if (!toDelete.has(k)) next[k] = v;
  }
  return next;
}

export function emptyRecycle(nodes: Record<string, VFSNode>): Record<string, VFSNode> {
  let next = nodes;
  const recycled = Object.values(nodes).filter((n) => n.parentId === VFS_IDS.recycle);
  for (const item of recycled) {
    next = deleteForever(next, item.id);
  }
  return next;
}

export function getNodeSizeBytes(nodes: Record<string, VFSNode>, id: string): number {
  const node = nodes[id];
  if (!node) return 0;
  if (node.kind === 'file') return node.content?.length ?? 0;
  let total = 0;
  for (const child of Object.values(nodes)) {
    if (child.parentId === id) {
      total += getNodeSizeBytes(nodes, child.id);
    }
  }
  return total;
}

interface VFSStore {
  nodes: Record<string, VFSNode>;
  createFolder: (parentId: string, name: string) => VFSNode;
  createFile: (parentId: string, name: string, content?: string, fileType?: VFSFileType) => VFSNode;
  writeFile: (id: string, content: string) => void;
  rename: (id: string, newName: string) => { error?: string };
  move: (id: string, targetParentId: string) => { error?: string };
  recycle: (id: string) => void;
  restore: (id: string) => void;
  removeForever: (id: string) => void;
  emptyRecycleBin: () => void;
}

export const useVFS = create<VFSStore>()(
  persist(
    (set) => {
      const maybePlayHdd = () => {
        const enabled =
          Number(getValue(useRegistry.getState().tree, SIM_REG_PATH, 'HDDSeekSounds')?.data ?? 0) === 1;
        if (enabled) soundEngine.playHddTick();
      };

      return {
        nodes: seedVFS(),
        createFolder: (parentId, name) => {
          let created!: VFSNode;
          set((state) => {
            const res = createNode(state.nodes, { parentId, name, kind: 'folder' });
            created = res.node;
            return { nodes: res.nodes };
          });
          maybePlayHdd();
          return created;
        },
        createFile: (parentId, name, content = '', fileType = 'text') => {
          let created!: VFSNode;
          set((state) => {
            const res = createNode(state.nodes, {
              parentId,
              name,
              kind: 'file',
              fileType,
              content,
            });
            created = res.node;
            return { nodes: res.nodes };
          });
          maybePlayHdd();
          return created;
        },
        writeFile: (id, content) => {
          set((state) => {
            const existing = state.nodes[id];
            if (!existing || existing.kind !== 'file') return state;
            return {
              nodes: {
                ...state.nodes,
                [id]: { ...existing, content, modifiedAt: Date.now() },
              },
            };
          });
          maybePlayHdd();
        },
        rename: (id, newName) => {
          let error: string | undefined;
          set((state) => {
            const res = renameNode(state.nodes, id, newName);
            error = res.error;
            return res.error ? state : { nodes: res.nodes };
          });
          return { error };
        },
        move: (id, targetParentId) => {
          let error: string | undefined;
          set((state) => {
            const res = moveNode(state.nodes, id, targetParentId);
            error = res.error;
            return res.error ? state : { nodes: res.nodes };
          });
          return { error };
        },
        recycle: (id) => {
          let changed = false;
          set((state) => {
            const next = recycleNode(state.nodes, id);
            changed = next !== state.nodes;
            return changed ? { nodes: next } : state;
          });
          if (changed) soundEngine.playRecycle();
        },
        restore: (id) => set((state) => ({ nodes: restoreNode(state.nodes, id) })),
        removeForever: (id) => set((state) => ({ nodes: deleteForever(state.nodes, id) })),
        emptyRecycleBin: () => {
          let changed = false;
          set((state) => {
            const hasItems = Object.values(state.nodes).some((n) => n.parentId === VFS_IDS.recycle);
            if (!hasItems) return state;
            changed = true;
            return { nodes: emptyRecycle(state.nodes) };
          });
          if (changed) soundEngine.playRecycle();
        },
      };
    },
    {
      name: 'winsim-vfs',
      version: 1,
    },
  ),
);
