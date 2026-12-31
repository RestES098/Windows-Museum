import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { VFS_IDS, useVFS } from '../kernel/vfs';

export type UndoEntry =
  | { kind: 'delete'; ids: string[] }
  | { kind: 'rename'; id: string; oldName: string; newName: string }
  | { kind: 'move'; moves: Array<{ id: string; oldParentId: string; newParentId: string }> }
  | { kind: 'create'; ids: string[] }
  | { kind: 'paste'; ids: string[] };

interface FileClipboardStore {
  mode: 'copy' | 'cut' | null;
  itemIds: string[];
  undoStack: UndoEntry[];
  setCopy: (ids: string[]) => void;
  setCut: (ids: string[]) => void;
  clear: () => void;
  recordUndo: (entry: UndoEntry) => void;
  pasteInto: (targetParentId: string) => string[];
  undoLast: () => string | null;
}

export const useFileClipboard = create<FileClipboardStore>((set, get) => ({
  mode: null,
  itemIds: [],
  undoStack: [],

  setCopy: (ids) => {
    const clean = ids.filter(Boolean);
    if (clean.length === 0) return;
    set({ mode: 'copy', itemIds: clean });
    try {
      soundEngine.playExplorerClick();
    } catch {
      /* ignore */
    }
  },

  setCut: (ids) => {
    const clean = ids.filter(Boolean);
    if (clean.length === 0) return;
    set({ mode: 'cut', itemIds: clean });
    try {
      soundEngine.playExplorerClick();
    } catch {
      /* ignore */
    }
  },

  clear: () => set({ mode: null, itemIds: [] }),

  recordUndo: (entry) =>
    set((s) => ({ undoStack: [...s.undoStack.slice(-24), entry] })),

  pasteInto: (targetParentId) => {
    const { mode, itemIds } = get();
    if (!mode || itemIds.length === 0) return [];
    const vfs = useVFS.getState();
    const affected: string[] = [];

    if (mode === 'copy') {
      for (const id of itemIds) {
        const src = vfs.nodes[id];
        if (!src || src.systemFolder) continue;
        const copyName = src.kind === 'file' ? `Copy of ${src.name}` : `${src.name} - Copy`;
        if (src.kind === 'folder') {
          const created = vfs.createFolder(targetParentId, copyName);
          affected.push(created.id);
        } else {
          const created = vfs.createFile(targetParentId, copyName, src.content ?? '', src.fileType ?? 'text');
          affected.push(created.id);
        }
      }
      if (affected.length > 0) {
        get().recordUndo({ kind: 'paste', ids: affected });
      }
    } else if (mode === 'cut') {
      const moves: Array<{ id: string; oldParentId: string; newParentId: string }> = [];
      for (const id of itemIds) {
        const src = vfs.nodes[id];
        if (!src || src.systemFolder || !src.parentId || src.parentId === targetParentId) continue;
        const oldParentId = src.parentId;
        const res = vfs.move(id, targetParentId);
        if (!res.error) {
          moves.push({ id, oldParentId, newParentId: targetParentId });
          affected.push(id);
        }
      }
      if (moves.length > 0) {
        get().recordUndo({ kind: 'move', moves });
      }
      set({ mode: null, itemIds: [] });
    }

    if (affected.length > 0) {
      try {
        soundEngine.playExplorerClick();
      } catch {
        /* ignore */
      }
    }
    return affected;
  },

  undoLast: () => {
    const stack = get().undoStack;
    if (stack.length === 0) return null;
    const entry = stack[stack.length - 1];
    set({ undoStack: stack.slice(0, -1) });

    const vfs = useVFS.getState();
    const isFa = useRealismStore.getState().lang === 'fa';

    if (entry.kind === 'delete') {
      for (const id of entry.ids) {
        if (vfs.nodes[id]?.parentId === VFS_IDS.recycle) {
          vfs.restore(id);
        }
      }
      return isFa ? 'عملیات حذف بازگردانی شد (Undo Delete)' : 'Restored deleted item(s) (Undo)';
    }

    if (entry.kind === 'rename') {
      if (vfs.nodes[entry.id]) {
        vfs.rename(entry.id, entry.oldName);
      }
      return isFa ? `نام به «${entry.oldName}» بازگردانده شد` : `Reverted rename to '${entry.oldName}'`;
    }

    if (entry.kind === 'move') {
      for (const m of entry.moves) {
        if (vfs.nodes[m.id]) {
          vfs.move(m.id, m.oldParentId);
        }
      }
      return isFa ? 'جابه‌جایی فایل بازگردانی شد (Undo Move)' : 'Reverted file move (Undo)';
    }

    if (entry.kind === 'create' || entry.kind === 'paste') {
      for (const id of entry.ids) {
        if (vfs.nodes[id]) {
          vfs.removeForever(id);
        }
      }
      return isFa ? 'ایجاد/چسباندن فایل لغو شد (Undo)' : 'Undid file creation/paste (Undo)';
    }

    return null;
  },
}));
