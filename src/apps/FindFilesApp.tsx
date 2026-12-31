/**
 * Phase 5F-2A-Final: Authentic Windows 95 / 98 SE "Find: All Files" Utility
 * - 3 classic tabs: Name & Location | Date | Advanced (Containing text & Size)
 * - Animated inline-SVG magnifying glass while searching LIVE across Shared VFS
 * - Wildcard (* and ?) + case-insensitive substring matching
 * - Real <EraFileIcon /> / <EraSpecialFolderIcon /> results table; double-click opens file/folder
 * - Zero Unicode emojis — pure inline SVGs only.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  detectSpecialFolderKind,
  EraFileIcon,
  EraSpecialFolderIcon,
} from '../components/EraFileIcons';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import type { VFSNode } from '../kernel/types';
import { VFS_IDS, getDisplayName, getNodeSizeBytes, useVFS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';
import {
  VFS_ROOT_E_ID,
  formatBytes,
  getVfsPath,
  isImageNode,
  openImageViewer,
} from '../system/vfsStore';
import { openWordPad } from './WordPadApp';

export const FIND_FILES_EVENT = 'wes:open-find-files';

export function openFindFiles(initialQuery?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ query?: string }>(FIND_FILES_EVENT, {
      detail: { query: initialQuery },
    }),
  );
}

const FIND_CSS = `
@keyframes ff-orbit {
  0% { transform: translate(0px, 0px); }
  25% { transform: translate(7px, -4px); }
  50% { transform: translate(2px, 5px); }
  75% { transform: translate(-6px, 2px); }
  100% { transform: translate(0px, 0px); }
}
.ff-orbiting {
  animation: ff-orbit 1.1s ease-in-out infinite;
}
`;

function wildcardToRegExp(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  const withWildcards = escaped.replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${withWildcards}$`, 'i');
}

export const FindFilesApp: React.FC<{ win9xEdition: '95' | '98' }> = ({ win9xEdition }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';

  const [open, setOpen] = useState(false);
  const win = useWindowDragResize({
    open,
    defaultWidth: 650,
    defaultHeight: 490,
    minWidth: 380,
    minHeight: 300,
  });
  const [tab, setTab] = useState<'name' | 'date' | 'advanced'>('name');
  const [named, setNamed] = useState('*');
  const [lookIn, setLookIn] = useState<string>('ALL');
  const [includeSubfolders, setIncludeSubfolders] = useState(true);
  const [dateFilter, setDateFilter] = useState<'all' | 'recent'>('all');
  const [recentDays, setRecentDays] = useState(30);
  const [containingText, setContainingText] = useState('');
  const [sizeMode, setSizeMode] = useState<'any' | 'min' | 'max'>('any');
  const [sizeKb, setSizeKb] = useState(1);

  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<VFSNode[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('Ready.');

  const timerRef = useRef<number | null>(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onOpen = (ev: Event) => {
      const detail = (ev as CustomEvent<{ query?: string }>).detail;
      setOpen(true);
      win.bringToFront();
      if (detail?.query !== undefined) setNamed(detail.query);
    };
    window.addEventListener(FIND_FILES_EVENT, onOpen);
    return () => {
      window.removeEventListener(FIND_FILES_EVENT, onOpen);
      stopTimer();
    };
  }, [stopTimer]);

  const executeSearch = useCallback(() => {
    stopTimer();
    setSearching(true);
    setHasSearched(false);
    setResults([]);
    setSelectedId(null);
    setStatusText(isFa ? 'در حال جستجو در Shared VFS...' : 'Searching...');

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      const nodes = useVFS.getState().nodes;
      const allNodes = Object.values(nodes);
      const q = named.trim();
      const hasWildcard = q.includes('*') || q.includes('?');
      const matcher = q && hasWildcard ? wildcardToRegExp(q) : null;
      const needle = q.toLowerCase();
      const textNeedle = containingText.trim().toLowerCase();
      const nowMs = Date.now();
      const maxAgeMs = Math.max(1, recentDays) * 86400_000;

      const isUnderRoot = (node: VFSNode, rootId: string): boolean => {
        let cur: VFSNode | undefined = node;
        let depth = 0;
        while (cur && depth < 16) {
          if (cur.parentId === rootId) return true;
          if (!includeSubfolders) return false;
          cur = cur.parentId ? nodes[cur.parentId] : undefined;
          depth++;
        }
        return false;
      };

      const hits = allNodes.filter((node) => {
        if (node.id === VFS_IDS.computer || node.id === VFS_IDS.recycle) return false;
        if (node.parentId === VFS_IDS.recycle) return false;
        if (
          node.id === VFS_IDS.rootC ||
          node.id === VFS_IDS.rootD ||
          node.id === VFS_ROOT_E_ID
        ) {
          return false;
        }
        if (lookIn !== 'ALL' && !isUnderRoot(node, lookIn)) return false;

        const disp = getDisplayName(node, era);
        if (q) {
          if (matcher) {
            if (!matcher.test(node.name) && !matcher.test(disp)) return false;
          } else if (
            !node.name.toLowerCase().includes(needle) &&
            !disp.toLowerCase().includes(needle)
          ) {
            return false;
          }
        }

        if (dateFilter === 'recent') {
          const ts = typeof node.modifiedAt === 'number' ? node.modifiedAt : nowMs;
          if (nowMs - ts > maxAgeMs) return false;
        }

        if (textNeedle) {
          const body = (node.content ?? '').toLowerCase();
          if (node.kind !== 'file' || !body.includes(textNeedle)) return false;
        }

        if (sizeMode !== 'any' && node.kind === 'file') {
          const bytes = getNodeSizeBytes(nodes, node.id);
          const threshold = Math.max(0, sizeKb) * 1024;
          if (sizeMode === 'min' && bytes < threshold) return false;
          if (sizeMode === 'max' && bytes > threshold) return false;
        }
        return true;
      });

      hits.sort((a, b) => a.name.localeCompare(b.name));
      setResults(hits);
      setSearching(false);
      setHasSearched(true);
      setStatusText(
        isFa
          ? `${hits.length} مورد یافت شد.`
          : `${hits.length} file(s) found`,
      );
    }, 520);
  }, [
    containingText,
    dateFilter,
    era,
    isFa,
    lookIn,
    named,
    recentDays,
    sizeKb,
    sizeMode,
    stopTimer,
  ]);

  const handleStop = () => {
    stopTimer();
    setSearching(false);
    setStatusText(isFa ? 'جستجو متوقف شد.' : 'Search stopped.');
  };

  const handleNewSearch = () => {
    stopTimer();
    setSearching(false);
    setNamed('');
    setContainingText('');
    setDateFilter('all');
    setSizeMode('any');
    setLookIn('ALL');
    setResults([]);
    setHasSearched(false);
    setSelectedId(null);
    setStatusText('Ready.');
  };

  const openMatch = (node: VFSNode) => {
    const wm = useWindowManager.getState();
    if (node.kind === 'folder') {
      wm.open('explorer', { folderId: node.id });
      return;
    }
    const low = node.name.toLowerCase();
    if (low.endsWith('.bat') || low.endsWith('.cmd')) {
      wm.open('terminal', { initialScriptPath: getVfsPath(node.id, era) });
    } else if (low.endsWith('.rtf') || low.endsWith('.wri')) {
      openWordPad({ nodeId: node.id, fileName: node.name });
    } else if (isImageNode(node)) {
      openImageViewer(node.id);
    } else {
      wm.open('notepad', { fileId: node.id });
    }
  };

  if (!open) return null;

  const nodes = useVFS.getState().nodes;

  return (
    <div
      data-testid="find-files-app"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={win.bringToFront}
      className="flex flex-col bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] p-0.5 text-xs select-none overflow-hidden"
      style={{ ...win.windowStyle, fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : '"MS Sans Serif", Tahoma, sans-serif' }}
    >
      <style>{FIND_CSS}</style>
      {/* Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-2 py-1 flex items-center justify-between text-white font-bold shrink-0 cursor-move"
        style={{
            background:
              win9xEdition === '98'
                ? 'linear-gradient(90deg, #000080 0%, #1084D0 100%)'
                : '#000080',
          }}
        >
          <span className="truncate">
            {isFa ? 'جستجو: همه فایل‌ها (Find: All Files)' : 'Find: All Files'}
          </span>
          <button
            type="button"
            onClick={() => {
              stopTimer();
              setOpen(false);
            }}
            aria-label="Close Find Files"
            className="w-4 h-4 bg-[#C0C0C0] text-black border-t border-l border-white border-r border-b border-r-[#404040] border-b-[#404040] text-[10px] leading-none flex items-center justify-center cursor-pointer"
          >
            ×
          </button>
        </div>

        {/* Classic Menu Bar */}
        <div className="px-2 py-0.5 flex items-center gap-3 border-b border-[#808080] text-[11px] shrink-0">
          <button type="button" onClick={handleNewSearch} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">
            File
          </button>
          <button
            type="button"
            onClick={() => {
              const hit = results.find((r) => r.id === selectedId);
              if (hit) openMatch(hit);
            }}
            className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer"
          >
            Edit
          </button>
          <button type="button" onClick={executeSearch} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">
            View
          </button>
          <span>Options</span>
          <span>Help</span>
        </div>

        {/* Tabs + Right Action Buttons */}
        <div className="p-2.5 flex flex-col sm:flex-row gap-3 shrink-0">
          <div className="flex-1 min-w-0">
            <div className="flex items-end gap-0.5">
              {(
                [
                  ['name', isFa ? 'نام و مسیر' : 'Name & Location'],
                  ['date', isFa ? 'تاریخ' : 'Date'],
                  ['advanced', isFa ? 'پیشرفته / متن' : 'Advanced'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`px-2.5 py-1 text-[11px] border-t-2 border-l-2 border-r-2 cursor-pointer ${
                    tab === id
                      ? 'bg-[#C0C0C0] border-t-white border-l-white border-r-[#404040] font-bold -mb-px z-10 pb-1.5'
                      : 'bg-[#B4B4B4] border-t-white border-l-white border-r-[#606060]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] p-2.5 space-y-2 bg-[#C0C0C0]">
              {tab === 'name' && (
                <>
                  <label className="flex items-center gap-2">
                    <span className="w-20 shrink-0 text-[11px]">{isFa ? 'نام فایل:' : 'Named:'}</span>
                    <input
                      data-testid="find-files-named-input"
                      value={named}
                      onChange={(e) => setNamed(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') executeSearch();
                      }}
                      placeholder="*.txt, README*, ..."
                      className="flex-1 min-w-0 px-1.5 py-1 bg-white border-t border-l border-[#404040] border-r border-b border-r-white border-b-white outline-none select-text text-[11px]"
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <span className="w-20 shrink-0 text-[11px]">{isFa ? 'جستجو در:' : 'Look in:'}</span>
                    <select
                      value={lookIn}
                      onChange={(e) => setLookIn(e.target.value)}
                      className="flex-1 min-w-0 px-1.5 py-1 bg-white border border-[#404040] text-[11px]"
                    >
                      <option value="ALL">All Local Drives (C:\, D:\, E:\)</option>
                      <option value={VFS_IDS.rootC}>Local Disk (C:\)</option>
                      <option value={VFS_IDS.desktop}>C:\Desktop</option>
                      <option value={VFS_IDS.documents}>C:\Documents</option>
                      <option value={VFS_IDS.rootD}>CD-ROM Drive (D:\)</option>
                      <option value={VFS_ROOT_E_ID}>Removable USB (E:\)</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[11px] ps-[88px]">
                    <input
                      type="checkbox"
                      checked={includeSubfolders}
                      onChange={(e) => setIncludeSubfolders(e.target.checked)}
                    />
                    <span>{isFa ? 'شامل زیرپوشه‌ها (Include subfolders)' : 'Include subfolders'}</span>
                  </label>
                </>
              )}

              {tab === 'date' && (
                <div className="space-y-2 text-[11px]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="ff-date"
                      checked={dateFilter === 'all'}
                      onChange={() => setDateFilter('all')}
                    />
                    <span>{isFa ? 'همه فایل‌ها' : 'All files'}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="ff-date"
                      checked={dateFilter === 'recent'}
                      onChange={() => setDateFilter('recent')}
                    />
                    <span>{isFa ? 'تغییریافته در روزهای گذشته:' : 'Find files modified during the previous:'}</span>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={recentDays}
                      onChange={(e) => setRecentDays(Math.max(1, Number(e.target.value) || 1))}
                      className="w-16 px-1 py-0.5 bg-white border border-[#404040] select-text"
                    />
                    <span>{isFa ? 'روز' : 'day(s)'}</span>
                  </label>
                </div>
              )}

              {tab === 'advanced' && (
                <div className="space-y-2 text-[11px]">
                  <label className="flex items-center gap-2">
                    <span className="w-24 shrink-0">{isFa ? 'شامل متن:' : 'Containing text:'}</span>
                    <input
                      data-testid="find-files-text-input"
                      value={containingText}
                      onChange={(e) => setContainingText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') executeSearch();
                      }}
                      className="flex-1 min-w-0 px-1.5 py-1 bg-white border border-[#404040] outline-none select-text"
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="w-24 shrink-0">{isFa ? 'حجم فایل:' : 'Size is:'}</span>
                    <select
                      value={sizeMode}
                      onChange={(e) => setSizeMode(e.target.value as 'any' | 'min' | 'max')}
                      className="px-1.5 py-1 bg-white border border-[#404040]"
                    >
                      <option value="any">{isFa ? 'مهم نیست' : 'Any size'}</option>
                      <option value="min">{isFa ? 'حداقل' : 'At least'}</option>
                      <option value="max">{isFa ? 'حداکثر' : 'At most'}</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={10240}
                      disabled={sizeMode === 'any'}
                      value={sizeKb}
                      onChange={(e) => setSizeKb(Math.max(0, Number(e.target.value) || 0))}
                      className="w-16 px-1 py-0.5 bg-white border border-[#404040] disabled:opacity-50 select-text"
                    />
                    <span>KB</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons + Orbiting Magnifying Glass */}
          <div className="flex sm:flex-col items-center gap-1.5 shrink-0 sm:w-[104px] pt-1 sm:pt-6">
            <button
              type="button"
              data-testid="find-files-start-btn"
              onClick={executeSearch}
              disabled={searching}
              className="w-full px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-black border-b-black font-bold text-[11px] cursor-pointer disabled:opacity-60"
            >
              {isFa ? 'شروع جستجو' : 'Find Now'}
            </button>
            <button
              type="button"
              onClick={handleStop}
              disabled={!searching}
              className="w-full px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] text-[11px] cursor-pointer disabled:opacity-50"
            >
              {isFa ? 'توقف' : 'Stop'}
            </button>
            <button
              type="button"
              onClick={handleNewSearch}
              className="w-full px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] text-[11px] cursor-pointer"
            >
              {isFa ? 'جستجوی جدید' : 'New Search'}
            </button>

            <div className="mt-1 hidden sm:flex items-center justify-center w-14 h-12 relative">
              <svg width="42" height="36" viewBox="0 0 42 36" fill="none" aria-hidden="true">
                <rect x="6" y="4" width="24" height="28" fill="#FFFFFF" stroke="#000000" strokeWidth="1.2" />
                <line x1="10" y1="10" x2="25" y2="10" stroke="#808080" strokeWidth="1.2" />
                <line x1="10" y1="15" x2="24" y2="15" stroke="#808080" strokeWidth="1.2" />
                <line x1="10" y1="20" x2="20" y2="20" stroke="#808080" strokeWidth="1.2" />
                <g className={searching ? 'ff-orbiting' : ''}>
                  <circle cx="24" cy="18" r="7" fill="#BFDBFE" fillOpacity="0.65" stroke="#000080" strokeWidth="2" />
                  <line x1="29" y1="23" x2="36" y2="30" stroke="#5C3A21" strokeWidth="3.2" strokeLinecap="round" />
                </g>
              </svg>
            </div>
          </div>
        </div>

        {/* Results Pane */}
        <div className="flex-1 min-h-[160px] mx-2.5 mb-2 bg-white border-t-2 border-l-2 border-[#404040] border-r-2 border-b-2 border-r-white border-b-white overflow-auto">
          <table className="w-full border-collapse text-[11px]">
            <thead className="sticky top-0 bg-[#C0C0C0] z-10">
              <tr className="text-start">
                <th className="px-2 py-1 border-r border-b border-[#808080] text-start font-normal">Name</th>
                <th className="px-2 py-1 border-r border-b border-[#808080] text-start font-normal">In Folder</th>
                <th className="px-2 py-1 border-r border-b border-[#808080] text-start font-normal">Size</th>
                <th className="px-2 py-1 border-b border-[#808080] text-start font-normal">Type</th>
              </tr>
            </thead>
            <tbody>
              {results.map((item) => {
                const parentPath = item.parentId ? getVfsPath(item.parentId, era) : 'C:\\';
                const bytes = item.kind === 'folder' ? 0 : getNodeSizeBytes(nodes, item.id);
                const selected = selectedId === item.id;
                return (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    onDoubleClick={() => openMatch(item)}
                    className={`cursor-pointer ${selected ? 'bg-[#000080] text-white' : 'hover:bg-[#E8F1FF]'}`}
                  >
                    <td className="px-2 py-1 flex items-center gap-1.5 whitespace-nowrap">
                      {item.kind === 'folder' ? (
                        <EraSpecialFolderIcon
                          era="95"
                          folderKind={detectSpecialFolderKind(item)}
                          size={15}
                        />
                      ) : (
                        <EraFileIcon era="95" node={item} size={15} />
                      )}
                      <span>{getDisplayName(item, era)}</span>
                    </td>
                    <td className="px-2 py-1 font-mono text-[10.5px] opacity-85 whitespace-nowrap">{parentPath}</td>
                    <td className="px-2 py-1 whitespace-nowrap">{item.kind === 'folder' ? '-' : formatBytes(bytes)}</td>
                    <td className="px-2 py-1 whitespace-nowrap">{item.kind === 'folder' ? 'File Folder' : (item.fileType || 'File')}</td>
                  </tr>
                );
              })}
              {hasSearched && results.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-neutral-500">
                    {isFa ? 'هیچ فایلی مطابق معیارهای جستجو پیدا نشد.' : 'No files matched your search criteria.'}
                  </td>
                </tr>
              )}
              {!hasSearched && !searching && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-neutral-500">
                    {isFa ? 'برای جستجوی زنده در Shared VFS روی Find Now کلیک کنید.' : 'Click Find Now to search Shared VFS.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Status Bar */}
        <div className="px-2 py-0.5 border-t border-[#808080] text-[10.5px] flex items-center justify-between shrink-0">
          <span data-testid="find-files-status">{statusText}</span>
          <span className="opacity-70">{isFa ? 'دابل‌کلیک برای باز کردن' : 'Double-click result to open'}</span>
        </div>
      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} />}
    </div>
  );
};
