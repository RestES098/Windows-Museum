import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  detectSpecialFolderKind,
  EraFileIcon,
  EraSpecialFolderIcon,
} from '../components/EraFileIcons';
import { useRealismStore } from '../components/realismStore';
import { EraIcon } from '../eras/icons';
import { useSystem } from '../kernel/system';
import { VFS_IDS, getNodeSizeBytes, useVFS } from '../kernel/vfs';
import { Z_LAYERS } from '../kernel/zLayers';
import { formatBytes, getVfsPath } from './vfsStore';

export const EraRecycleBin: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const open = useRealismStore((s) => s.recycleBinOpen);
  const setOpen = useRealismStore((s) => s.setRecycleBinOpen);

  const nodes = useVFS((s) => s.nodes);
  const restoreFromRecycle = useVFS((s) => s.restore);
  const emptyRecycleBin = useVFS((s) => s.emptyRecycleBin);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const recycleBinItems = Object.values(nodes).filter((n) => n.parentId === VFS_IDS.recycle);

  useEffect(() => {
    if (!open) {
      setSelectedIds([]);
      setConfirmEmpty(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmEmpty) {
          setConfirmEmpty(false);
        } else {
          setOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, confirmEmpty, setOpen]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleRestoreSelected = () => {
    for (const id of selectedIds) {
      restoreFromRecycle(id);
    }
    setSelectedIds([]);
    try {
      soundEngine.playExplorerClick();
    } catch {
      /* ignore */
    }
  };

  const handleRestoreAll = () => {
    for (const item of recycleBinItems) {
      restoreFromRecycle(item.id);
    }
    setSelectedIds([]);
    try {
      soundEngine.playExplorerClick();
    } catch {
      /* ignore */
    }
  };

  const handleConfirmEmpty = () => {
    emptyRecycleBin();
    setSelectedIds([]);
    setConfirmEmpty(false);
    try {
      soundEngine.unlock();
      soundEngine.playRecycleCrunch();
    } catch {
      /* ignore */
    }
  };

  const containerClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
      : isAero
        ? 'bg-slate-900/86 text-white border border-white/60 rounded-xl shadow-2xl backdrop-blur-xl'
        : isWin11
          ? 'bg-slate-900/92 text-slate-100 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-2xl'
          : 'bg-neutral-900/95 text-white border border-white/20 shadow-2xl';

  return (
    <div
      data-testid="era-recycle-bin"
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-black/35 flex items-center justify-center p-2"
      style={{ zIndex: Z_LAYERS.flyout + 10 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[560px] max-w-[96vw] overflow-hidden text-xs select-none ${containerClass}`}
      >
        {/* Titlebar */}
        <div
          className="flex items-center justify-between px-3 py-1.5 font-semibold text-white"
          style={{
            background: isClassic
              ? '#000080'
              : isXP
                ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                : isAero
                  ? 'linear-gradient(90deg, rgba(30,136,229,0.75), rgba(14,116,144,0.85))'
                  : 'rgba(255,255,255,0.06)',
          }}
        >
          <span className="flex items-center gap-2">
            <EraIcon kind={recycleBinItems.length > 0 ? 'recycle-full' : 'recycle-empty'} size={18} />
            <span>{isFa ? 'سطل زباله (Recycle Bin)' : 'Recycle Bin'}</span>
            <span className="opacity-75 text-[11px]">({recycleBinItems.length})</span>
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-5 h-5 flex items-center justify-center bg-red-600/85 hover:bg-red-600 text-white cursor-pointer rounded-xs"
          >
            ×
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="px-3 py-2 border-b border-current/15 flex items-center gap-2 flex-wrap bg-black/5">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleRestoreSelected}
            className="px-2.5 py-1 rounded border border-current/25 bg-white/10 hover:bg-sky-500/20 disabled:opacity-40 cursor-pointer font-medium inline-flex items-center gap-1.5"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M5.5 3.5L2 7l3.5 3.5M2.5 7H10a4 4 0 0 1 0 8" />
            </svg>
            <span>{isFa ? 'بازیابی انتخاب‌شده' : 'Restore Selected'}</span>
          </button>
          <button
            type="button"
            disabled={recycleBinItems.length === 0}
            onClick={handleRestoreAll}
            className="px-2.5 py-1 rounded border border-current/25 bg-white/10 hover:bg-sky-500/20 disabled:opacity-40 cursor-pointer font-medium inline-flex items-center gap-1.5"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M13 8a5 5 0 1 1-1.5-3.6L13 6M13 2.5V6H9.5" />
            </svg>
            <span>{isFa ? 'بازیابی همه' : 'Restore All'}</span>
          </button>
          <button
            type="button"
            disabled={recycleBinItems.length === 0}
            onClick={() => setConfirmEmpty(true)}
            className="ms-auto px-2.5 py-1 rounded border border-red-500/50 bg-red-600/15 hover:bg-red-600/30 disabled:opacity-40 cursor-pointer font-semibold text-red-600 dark:text-red-300 inline-flex items-center gap-1.5"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M2.5 4h11M6 4V2.5h4V4M4.2 4l.7 9.5h6.2l.7-9.5" />
            </svg>
            <span>{isFa ? 'خالی کردن سطل زباله' : 'Empty Recycle Bin'}</span>
          </button>
        </div>

        {/* Item Table */}
        <div
          className={`min-h-[220px] max-h-[300px] overflow-y-auto p-2 ${
            isClassic || isXP ? 'bg-white text-black' : 'bg-black/20'
          }`}
        >
          {recycleBinItems.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center gap-2 opacity-65">
              <EraIcon kind="recycle-empty" size={44} />
              <span>{isFa ? 'سطل زباله خالی است.' : 'Recycle Bin is empty.'}</span>
            </div>
          ) : (
            <div className="space-y-1">
              {recycleBinItems.map((item) => {
                const selected = selectedIds.includes(item.id);
                const bytes = getNodeSizeBytes(nodes, item.id);
                const originPath = getVfsPath(item.deletedFrom, era);
                const deletedStr = item.deletedAt
                  ? new Date(item.deletedAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '—';
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleSelect(item.id)}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded cursor-pointer border ${
                      selected
                        ? 'bg-sky-600 text-white border-sky-400'
                        : 'border-transparent hover:bg-sky-500/15'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleSelect(item.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                      {item.kind === 'folder' ? (
                        <EraSpecialFolderIcon
                          era={era}
                          folderKind={detectSpecialFolderKind(item)}
                          size={20}
                        />
                      ) : (
                        <EraFileIcon era={era} node={item} size={20} />
                      )}
                      <div className="min-w-0">
                        <div className="font-medium truncate">{item.name}</div>
                        <div className="text-[10px] opacity-70 truncate" dir="ltr">
                          {originPath} · {deletedStr}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[10.5px] opacity-85 shrink-0">
                      <span className="font-mono">{formatBytes(bytes)}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          restoreFromRecycle(item.id);
                          try {
                            soundEngine.playExplorerClick();
                          } catch {
                            /* ignore */
                          }
                        }}
                        className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] hover:bg-emerald-500 cursor-pointer"
                      >
                        {isFa ? 'بازیابی' : 'Restore'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Confirm Empty Banner */}
        {confirmEmpty && (
          <div className="px-3.5 py-2.5 border-t border-red-500/40 bg-red-600/15 flex items-center justify-between gap-2">
            <span className="font-medium">
              {isFa
                ? `آیا مطمئن هستید که ${recycleBinItems.length} مورد برای همیشه حذف شوند؟`
                : `Permanently delete these ${recycleBinItems.length} item(s)?`}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleConfirmEmpty}
                className="px-3 py-1 rounded bg-red-600 hover:bg-red-500 text-white font-semibold cursor-pointer"
              >
                {isFa ? 'بله، حذف کن' : 'Yes'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmEmpty(false)}
                className="px-3 py-1 rounded bg-black/20 hover:bg-black/30 cursor-pointer"
              >
                {isFa ? 'انصراف' : 'No'}
              </button>
            </div>
          </div>
        )}

        {/* Status Bar */}
        <div className="px-3 py-1.5 border-t border-current/15 text-[11px] opacity-80 flex items-center justify-between">
          <span>
            {isFa ? `${recycleBinItems.length} مورد در سطل زباله` : `${recycleBinItems.length} object(s)`}
          </span>
          <span>{isFa ? 'متصل به فایل‌سیستم مشترک (VFS)' : 'Connected to Shared Time-Travel VFS'}</span>
        </div>
      </div>
    </div>
  );
};
