/**
 * Phase 5B-1: Authentic 9-Era Open / Save As Common File Dialog
 * Zero Unicode emojis — crisp inline SVGs, 100% wired to shared VFS (`vfsStore.ts`).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  detectSpecialFolderKind,
  EraFileIcon,
  EraSpecialFolderIcon,
} from '../../components/EraFileIcons';
import type { EraId, VFSNode } from '../../kernel/types';
import { VFS_IDS } from '../../kernel/vfs';
import { Z_LAYERS } from '../../kernel/zLayers';
import {
  VFS_DOWNLOADS_ID,
  VFS_ROOT_E_ID,
  createFolder,
  getFileExtension,
  getVfsPath,
  isImageNode,
  isTextNode,
  useVfs,
} from '../../system/vfsStore';

export interface VfsFileDialogProps {
  open: boolean;
  mode: 'open' | 'save';
  era: EraId;
  darkMode?: boolean;
  isFa: boolean;
  initialDirId?: string;
  defaultFileName?: string;
  filter?: 'all' | 'text' | 'image';
  onConfirm: (res: { nodeId?: string; parentId: string; fileName: string }) => void;
  onCancel: () => void;
}

const TinyNodeIcon: React.FC<{ node: VFSNode; era: EraId }> = ({ node, era }) => {
  if (node.kind === 'folder') {
    return <EraSpecialFolderIcon era={era} folderKind={detectSpecialFolderKind(node)} size={18} />;
  }
  if (node.kind === 'drive') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0" aria-hidden="true">
        <rect x="1.5" y="4.5" width="13" height="7.5" rx="1.2" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        <circle cx="11.5" cy="8.2" r="1" fill="#0284C7" />
      </svg>
    );
  }
  return <EraFileIcon era={era} node={node} size={18} />;
};

export const VfsFileDialog: React.FC<VfsFileDialogProps> = ({
  open,
  mode,
  era,
  darkMode = false,
  isFa,
  initialDirId = VFS_IDS.documents,
  defaultFileName = 'Untitled.txt',
  filter: initialFilter = 'text',
  onConfirm,
  onCancel,
}) => {
  const { nodes } = useVfs();
  const [dirId, setDirId] = useState(initialDirId);
  const [fileName, setFileName] = useState(defaultFileName);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'text' | 'image'>(initialFilter);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [folderDraft, setFolderDraft] = useState('New Folder');

  const wasOpenRef = useRef(false);
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      const latestNodes = nodesRef.current;
      setDirId(latestNodes[initialDirId] ? initialDirId : VFS_IDS.documents);
      setFileName(defaultFileName);
      setSelectedId(null);
      setFilterMode(initialFilter);
      setCreatingFolder(false);
      setFolderDraft('New Folder');
    }
    wasOpenRef.current = open;
  }, [open, initialDirId, defaultFileName, initialFilter]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancelRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  const places = useMemo(() => {
    const base = [
      { id: VFS_IDS.desktop, label: isFa ? 'دسکتاپ' : 'Desktop' },
      { id: VFS_IDS.documents, label: isFa ? 'اسناد' : 'Documents' },
      { id: VFS_IDS.pictures, label: isFa ? 'تصاویر' : 'Pictures' },
      { id: VFS_DOWNLOADS_ID, label: isFa ? 'دانلودها' : 'Downloads' },
      { id: VFS_IDS.rootC, label: 'C:\\' },
    ];
    if (era !== '1.0' && era !== '3.1') {
      base.push({ id: VFS_ROOT_E_ID, label: isFa ? 'فلش USB (E:)' : 'USB (E:)' });
    }
    return base.filter((p) => Boolean(nodes[p.id]));
  }, [era, isFa, nodes]);

  const entries = useMemo(() => {
    const list = Object.values(nodes).filter((n) => n.parentId === dirId && !n.props?.hiddenSystem);
    return list
      .filter((n) => {
        if (n.kind !== 'file') return true;
        if (filterMode === 'all') return true;
        if (filterMode === 'text') return isTextNode(n);
        return isImageNode(n);
      })
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'folder' || a.kind === 'drive' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [dirId, filterMode, nodes]);

  if (!open) return null;

  const is16Bit = era === '1.0' || era === '3.1';
  const is9x = era === '95';
  const isXp = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isModernDark = (era === '10' || era === '11') && darkMode;
  const isWin11 = era === '11';

  const frameCls = is16Bit
    ? 'bg-white text-black border-2 border-black shadow-[4px_4px_0_#000] rounded-none font-mono'
    : is9x
      ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] rounded-none'
      : isXp
        ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-md shadow-2xl'
        : isAero
          ? 'bg-[#F5F8FC] text-slate-900 border border-[#5C89B2] rounded-lg shadow-2xl'
          : isModernDark
            ? `bg-[#202020] text-slate-100 border border-white/15 shadow-2xl ${isWin11 ? 'rounded-xl' : 'rounded-none'}`
            : `bg-white text-slate-900 border border-slate-300 shadow-2xl ${isWin11 ? 'rounded-xl' : 'rounded-none'}`;

  const titleBg = is16Bit
    ? '#000000'
    : is9x
      ? '#000080'
      : isXp
        ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
        : isAero
          ? 'linear-gradient(180deg, #243846 0%, #0F1E28 100%)'
          : isModernDark
            ? '#1A1A1A'
            : '#F3F3F3';

  const titleFg = is16Bit || is9x || isXp || isAero || isModernDark ? '#FFFFFF' : '#111111';

  const handleGoUp = () => {
    const cur = nodes[dirId];
    if (cur?.parentId && cur.parentId !== dirId && nodes[cur.parentId]) {
      setDirId(cur.parentId);
      setSelectedId(null);
    }
  };

  const handleCreateFolder = () => {
    const clean = folderDraft.trim() || 'New Folder';
    const created = createFolder(dirId, clean);
    setCreatingFolder(false);
    setFolderDraft('New Folder');
    if (created) {
      setSelectedId(created.id);
    }
  };

  const submit = () => {
    const cleanName = fileName.trim();
    if (!cleanName) return;
    if (mode === 'open') {
      const target =
        (selectedId && nodes[selectedId]?.kind === 'file' ? nodes[selectedId] : undefined) ??
        entries.find((e) => e.kind === 'file' && e.name.toLowerCase() === cleanName.toLowerCase());
      if (!target) return;
      onConfirm({ nodeId: target.id, parentId: dirId, fileName: target.name });
      return;
    }
    const existing = entries.find((e) => e.kind === 'file' && e.name.toLowerCase() === cleanName.toLowerCase());
    const finalName =
      !existing && !getFileExtension(cleanName) && filterMode === 'text' ? `${cleanName}.txt` : cleanName;
    onConfirm({ nodeId: existing?.id, parentId: dirId, fileName: finalName });
  };

  const dialogMarkup = (
    <div
      data-testid="vfs-file-dialog"
      className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 pointer-events-auto"
      style={{ zIndex: Math.max(Z_LAYERS.flyout + 60, 12500) }}
      onPointerDown={onCancel}
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className={`w-[560px] max-w-[94vw] max-h-[85dvh] overflow-y-auto text-xs select-none ${frameCls}`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div
          className="px-3 py-1.5 flex items-center justify-between font-semibold"
          style={{ background: titleBg, color: titleFg }}
        >
          <span>
            {mode === 'open'
              ? isFa
                ? 'باز کردن فایل'
                : 'Open'
              : isFa
                ? 'ذخیره به نام...'
                : 'Save As'}
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="w-5 h-5 flex items-center justify-center hover:bg-red-600 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>

        {/* Path & Actions Bar */}
        <div className="px-3 py-2 flex flex-wrap items-center gap-2 border-b border-black/15">
          <button
            type="button"
            onClick={handleGoUp}
            className="px-2 py-1 border border-black/25 rounded-sm text-[11px] font-medium hover:bg-black/10 cursor-pointer flex items-center gap-1"
            title={isFa ? 'پوشه بالاتر' : 'Up one level'}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M8 13V4M4 7.5L8 3.5l4 4" />
            </svg>
            <span>{isFa ? 'بالا' : 'Up'}</span>
          </button>
          <div className="flex-1 min-w-[160px] px-2 py-1 border border-black/25 bg-white text-black font-mono text-[11px] truncate" dir="ltr">
            {getVfsPath(dirId, era)}
          </div>
          <button
            type="button"
            onClick={() => setCreatingFolder((v) => !v)}
            className="px-2 py-1 border border-black/25 rounded-sm text-[11px] font-medium hover:bg-black/10 cursor-pointer"
          >
            {isFa ? '+ پوشه' : '+ Folder'}
          </button>
        </div>

        {creatingFolder && (
          <div className="px-3 py-1.5 bg-amber-50 text-black border-b border-amber-300 flex items-center gap-2">
            <input
              type="text"
              value={folderDraft}
              onChange={(e) => setFolderDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
              className="flex-1 px-2 py-0.5 bg-white border border-slate-400 text-[11px]"
              autoFocus
            />
            <button type="button" onClick={handleCreateFolder} className="px-2.5 py-0.5 bg-[#0067C0] text-white text-[11px] cursor-pointer">
              {isFa ? 'ایجاد' : 'Create'}
            </button>
          </div>
        )}

        {/* Body: Places Bar + File List */}
        <div className="flex min-h-[220px] max-h-[45vh]">
          <aside className={`w-28 sm:w-32 shrink-0 p-2 border-e border-black/15 space-y-1 overflow-y-auto ${isModernDark ? 'bg-[#1A1A1A]' : isXp ? 'bg-[#D6DFF7]' : 'bg-black/[0.04]'}`}>
            {places.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setDirId(p.id);
                  setSelectedId(null);
                }}
                className={`w-full text-start px-2 py-1.5 rounded-sm text-[11px] font-medium cursor-pointer truncate ${
                  dirId === p.id ? 'bg-[#0067C0] text-white' : 'hover:bg-black/10'
                }`}
              >
                {p.label}
              </button>
            ))}
          </aside>

          <div className={`flex-1 min-w-0 overflow-y-auto p-2 space-y-0.5 ${isModernDark ? 'bg-[#262626]' : 'bg-white text-black'}`}>
            {entries.length === 0 ? (
              <div className="py-10 text-center opacity-55 text-[11px]">
                {isFa ? 'این پوشه خالی است.' : 'No matching items in this folder.'}
              </div>
            ) : (
              entries.map((item) => {
                const isSel = selectedId === item.id;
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
                        onConfirm({ nodeId: item.id, parentId: dirId, fileName: item.name });
                      }
                    }}
                    className={`w-full px-2 py-1.5 flex items-center gap-2 text-start text-[11.5px] cursor-pointer rounded-sm ${
                      isSel ? 'bg-[#0067C0] text-white' : isModernDark ? 'hover:bg-white/10' : 'hover:bg-sky-50'
                    }`}
                  >
                    <TinyNodeIcon node={item} era={era} />
                    <span className="truncate flex-1">{item.name}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-3 py-2.5 border-t border-black/15 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[11px] font-medium shrink-0">{isFa ? 'نام فایل:' : 'File name:'}</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              className="flex-1 min-w-[140px] px-2 py-1 bg-white text-black border border-slate-400 text-[11.5px]"
              dir="ltr"
            />
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as 'all' | 'text' | 'image')}
              className="px-2 py-1 bg-white text-black border border-slate-400 text-[11px]"
            >
              <option value="text">Text (*.txt; *.md; *.bat)</option>
              <option value="image">Images (*.svg; *.png; *.jpg)</option>
              <option value="all">All Files (*.*)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={submit}
              className="px-4 py-1 bg-[#0067C0] text-white font-semibold rounded-sm cursor-pointer hover:brightness-110"
            >
              {mode === 'open' ? (isFa ? 'باز کردن' : 'Open') : isFa ? 'ذخیره' : 'Save'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-1 border border-black/25 rounded-sm cursor-pointer hover:bg-black/10"
            >
              {isFa ? 'انصراف' : 'Cancel'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(dialogMarkup, document.body) : dialogMarkup;
};
