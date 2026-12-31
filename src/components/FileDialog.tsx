import React, { useMemo, useState } from 'react';
import { BaselineIcon, BaselineIconKind } from '../eras/baseline/icons';
import { useSystem } from '../kernel/system';
import { FileDialogOptions, VFSNode } from '../kernel/types';
import { VFS_IDS, getChildren, getDisplayName, getDriveD, getPath, isValidFilename, useVFS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

export const FileDialog: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const opts = props as unknown as FileDialogOptions;
  const mode = opts.mode ?? 'open';
  const filter = opts.filter ?? 'all';

  const era = useSystem((s) => s.era);
  const nodes = useVFS((s) => s.nodes);
  const resolveFileDialog = useWindowManager((s) => s.resolveFileDialog);
  const showMessageBox = useWindowManager((s) => s.showMessageBox);

  const [dirId, setDirId] = useState<string>(opts.initialDirId ?? VFS_IDS.documents);
  const [fileName, setFileName] = useState<string>(opts.defaultFileName ?? '');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const items = useMemo(() => {
    if (dirId === VFS_IDS.computer) {
      return [nodes[VFS_IDS.rootC], getDriveD(era).drive].filter(Boolean) as VFSNode[];
    }
    const raw = getChildren(nodes, dirId, era);
    return raw.filter((item) => {
      if (item.kind === 'folder' || item.kind === 'drive') return true;
      if (filter === 'text') return item.fileType === 'text';
      if (filter === 'image') return item.fileType === 'image';
      if (filter === 'exe') return item.fileType === 'exe';
      return true;
    });
  }, [nodes, dirId, era, filter]);

  const goUp = () => {
    if (dirId === VFS_IDS.computer) return;
    if (dirId === VFS_IDS.rootC || dirId === VFS_IDS.rootD) {
      setDirId(VFS_IDS.computer);
      return;
    }
    const cur = nodes[dirId];
    setDirId(cur?.parentId ?? VFS_IDS.computer);
  };

  const handleConfirm = async () => {
    const trimmed = fileName.trim();
    if (!trimmed) return;

    if (dirId === VFS_IDS.computer || dirId === VFS_IDS.rootD) {
      if (mode === 'save') {
        await showMessageBox({
          title: 'Save As',
          message: 'You cannot save files to this read-only location.',
          icon: 'warning',
          buttons: ['OK'],
        });
        return;
      }
      const match = items.find(
        (i) => i.name.toLowerCase() === trimmed.toLowerCase() || i.id === selectedId,
      );
      if (match && match.kind === 'file') {
        resolveFileDialog(windowId, { action: 'confirm', nodeId: match.id, parentId: dirId, fileName: match.name });
      }
      return;
    }

    if (mode === 'open') {
      const hit =
        (selectedId && nodes[selectedId]) ||
        items.find((i) => i.name.toLowerCase() === trimmed.toLowerCase());
      if (!hit) {
        await showMessageBox({
          title: 'Open',
          message: `${trimmed}\nFile not found.\nCheck the file name and try again.`,
          icon: 'warning',
          buttons: ['OK'],
        });
        return;
      }
      if (hit.kind === 'folder' || hit.kind === 'drive') {
        setDirId(hit.id);
        setSelectedId(null);
        return;
      }
      resolveFileDialog(windowId, {
        action: 'confirm',
        nodeId: hit.id,
        parentId: dirId,
        fileName: hit.name,
      });
      return;
    }

    // Save mode
    const finalName =
      filter === 'text' && !trimmed.includes('.')
        ? `${trimmed}.txt`
        : filter === 'image' && !trimmed.includes('.')
          ? `${trimmed}.png`
          : trimmed;
    if (!isValidFilename(finalName)) {
      await showMessageBox({
        title: 'Save As',
        message: 'A file name cannot contain any of the following characters: \\ / : * ? " < > |',
        icon: 'error',
        buttons: ['OK'],
      });
      return;
    }

    const existing = items.find(
      (i) => i.kind === 'file' && i.name.toLowerCase() === finalName.toLowerCase(),
    );
    if (existing) {
      const ans = await showMessageBox({
        title: 'Confirm Save As',
        message: `${existing.name} already exists.\nDo you want to replace it?`,
        icon: 'warning',
        buttons: ['Yes', 'No'],
      });
      if (ans !== 'Yes') return;
      resolveFileDialog(windowId, {
        action: 'confirm',
        nodeId: existing.id,
        parentId: dirId,
        fileName: existing.name,
      });
      return;
    }

    resolveFileDialog(windowId, {
      action: 'confirm',
      parentId: dirId,
      fileName: finalName,
    });
  };

  const iconFor = (n: VFSNode): BaselineIconKind => {
    if (n.id === VFS_IDS.rootC) return 'drive-c';
    if (n.id === VFS_IDS.rootD) return 'drive-d';
    if (n.kind === 'folder') return 'folder';
    if (n.fileType === 'exe') return 'exe';
    if (n.fileType === 'system') return 'system';
    return 'text';
  };

  return (
    <div className="flex flex-col h-full p-2.5 gap-2 text-xs">
      <div className="flex items-center gap-1.5">
        <span className="opacity-75 shrink-0">{mode === 'save' ? 'Save in:' : 'Look in:'}</span>
        <div className="flex-1 px-2 py-1 bg-white text-black border border-black/30 truncate">
          {getPath(nodes, dirId, era)}
        </div>
        <button type="button" onClick={goUp} className="win-btn">
          Up
        </button>
        <button type="button" onClick={() => setDirId(VFS_IDS.rootC)} className="win-btn">
          C:
        </button>
        <button type="button" onClick={() => setDirId(VFS_IDS.rootD)} className="win-btn">
          D:
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-auto bg-white text-black border border-black/30 p-1.5">
        {items.length === 0 ? (
          <div className="p-3 text-neutral-500 italic">No matching items in this folder.</div>
        ) : (
          <div className="grid grid-cols-2 gap-1">
            {items.map((item) => {
              const selected = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    if (item.kind === 'file') setFileName(item.name);
                  }}
                  onDoubleClick={() => {
                    if (item.kind === 'folder' || item.kind === 'drive') {
                      setDirId(item.id);
                      setSelectedId(null);
                    } else {
                      setFileName(item.name);
                      setSelectedId(item.id);
                      void handleConfirm();
                    }
                  }}
                  className="flex items-center gap-2 px-2 py-1 text-left rounded-sm cursor-pointer"
                  style={{
                    background: selected ? 'var(--menu-hover-bg)' : 'transparent',
                    color: selected ? 'var(--menu-hover-fg)' : '#111827',
                  }}
                >
                  <BaselineIcon kind={iconFor(item)} size={16} className="shrink-0" />
                  <span className="truncate">{getDisplayName(item, era)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <label className="w-20 shrink-0">File name:</label>
        <input
          type="text"
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleConfirm();
            if (e.key === 'Escape') resolveFileDialog(windowId, { action: 'cancel' });
          }}
          className="flex-1 px-2 py-1 bg-white text-black border border-black/35 outline-none select-text"
        />
        <button type="button" onClick={() => void handleConfirm()} className="win-btn min-w-[74px]">
          {mode === 'save' ? 'Save' : 'Open'}
        </button>
        <button
          type="button"
          onClick={() => resolveFileDialog(windowId, { action: 'cancel' })}
          className="win-btn min-w-[74px]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
