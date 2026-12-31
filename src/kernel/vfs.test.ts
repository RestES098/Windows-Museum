import { describe, expect, it } from 'vitest';
import {
  VFS_IDS,
  createNode,
  deleteForever,
  emptyRecycle,
  getChildren,
  getDriveD,
  getPath,
  moveNode,
  recycleNode,
  renameNode,
  resolvePath,
  restoreNode,
  seedVFS,
  toDos83,
  uniqueName,
} from './vfs';

describe('vfs pure operations', () => {
  it('seeds expected root and desktop files and resolves paths by era alias', () => {
    const nodes = seedVFS(1000);
    expect(getPath(nodes, VFS_IDS.desktop, '95')).toBe('C:\\Desktop');
    expect(getPath(nodes, VFS_IDS.documents, '95')).toBe('C:\\My Documents');
    expect(getPath(nodes, VFS_IDS.documents, '11')).toBe('C:\\Users\\User\\Documents');
    expect(getPath(nodes, 'seed-readme', '95')).toBe('C:\\Desktop\\Read Me.txt');

    expect(resolvePath(nodes, 'C:\\My Documents\\Letter to Bill.txt', '95')?.id).toBe('seed-letter');
    expect(resolvePath(nodes, 'c:\\users\\user\\documents\\letter to bill.txt', '11')?.id).toBe(
      'seed-letter',
    );
    expect(resolvePath(nodes, 'C:\\DESKTOP\\README~1.TXT', '1.0')?.id).toBe('seed-readme');
  });

  it('generates uniqueName suffixes case-insensitively', () => {
    let nodes = seedVFS(1000);
    expect(uniqueName(nodes, VFS_IDS.desktop, 'Read Me.txt')).toBe('Read Me (2).txt');
    expect(uniqueName(nodes, VFS_IDS.desktop, 'read me.txt')).toBe('read me (2).txt');
    const created = createNode(nodes, {
      parentId: VFS_IDS.desktop,
      name: 'New Folder',
      kind: 'folder',
    });
    nodes = created.nodes;
    expect(uniqueName(nodes, VFS_IDS.desktop, 'new folder')).toBe('new folder (2)');
  });

  it('rejects duplicate names and invalid characters on rename', () => {
    let nodes = seedVFS(1000);
    const f1 = createNode(nodes, {
      parentId: VFS_IDS.desktop,
      name: 'alpha.txt',
      kind: 'file',
    });
    nodes = f1.nodes;
    const dup = renameNode(nodes, f1.node.id, 'READ ME.TXT');
    expect(dup.error).toBeTruthy();

    const invalid = renameNode(nodes, f1.node.id, 'bad:name.txt');
    expect(invalid.error).toBeTruthy();

    const ok = renameNode(nodes, f1.node.id, 'beta.txt');
    expect(ok.error).toBeUndefined();
    expect(ok.nodes[f1.node.id].name).toBe('beta.txt');
  });

  it('supports recycle and restore including missing original parent fallback', () => {
    let nodes = seedVFS(1000);
    const dir = createNode(nodes, {
      parentId: VFS_IDS.desktop,
      name: 'Temp',
      kind: 'folder',
    });
    nodes = dir.nodes;
    const file = createNode(nodes, {
      parentId: dir.node.id,
      name: 'note.txt',
      kind: 'file',
      content: 'hello',
    });
    nodes = file.nodes;

    nodes = recycleNode(nodes, file.node.id, 2000);
    expect(nodes[file.node.id].parentId).toBe(VFS_IDS.recycle);
    expect(nodes[file.node.id].deletedFrom).toBe(dir.node.id);

    // Delete original parent permanently, then restore file -> falls back to Desktop
    nodes = deleteForever(nodes, dir.node.id);
    nodes = restoreNode(nodes, file.node.id, 3000);
    expect(nodes[file.node.id].parentId).toBe(VFS_IDS.desktop);
    expect(nodes[file.node.id].content).toBe('hello');
  });

  it('blocks moving a folder into its own descendant', () => {
    let nodes = seedVFS(1000);
    const parent = createNode(nodes, {
      parentId: VFS_IDS.desktop,
      name: 'Parent',
      kind: 'folder',
    });
    nodes = parent.nodes;
    const child = createNode(nodes, {
      parentId: parent.node.id,
      name: 'Child',
      kind: 'folder',
    });
    nodes = child.nodes;

    const res = moveNode(nodes, parent.node.id, child.node.id);
    expect(res.error).toBeTruthy();
  });

  it('formats DOS 8.3 names and empties recycle bin cleanly', () => {
    expect(toDos83('My Letter.txt')).toBe('MYLETT~1.TXT');
    expect(toDos83('Read Me.txt')).toBe('README~1.TXT');
    expect(toDos83('CONFIG.SYS')).toBe('CONFIG.SYS');

    let nodes = seedVFS(1000);
    const file = createNode(nodes, {
      parentId: VFS_IDS.desktop,
      name: 'trash.txt',
      kind: 'file',
    });
    nodes = recycleNode(file.nodes, file.node.id);
    expect(getChildren(nodes, VFS_IDS.recycle, '95').length).toBe(1);
    nodes = emptyRecycle(nodes);
    expect(getChildren(nodes, VFS_IDS.recycle, '95').length).toBe(0);
  });

  it('builds dynamic virtual D: optical media per era and empty disc in Windows 11', () => {
    const d95 = getDriveD('95');
    const names95 = d95.children.map((c) => c.name);
    expect(names95).toContain('SETUP.EXE');
    expect(names95).toContain('WINXP_SETUP.EXE');
    expect(d95.children.find((c) => c.name === 'SETUP.EXE')?.props?.upgradeTo).toBe('xp');

    const d11 = getDriveD('11');
    expect(d11.children).toHaveLength(0);
    expect(d11.drive.props?.empty).toBe(true);
  });
});
