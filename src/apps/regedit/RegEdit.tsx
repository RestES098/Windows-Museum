/**
 * Phase 5D-1: Ground-Up 9-Era Live OS-Bound Registry Editor (`regedit.exe`)
 * - 5 hives (`HKCR`, `HKCU`, `HKLM`, `HKU`, `HKCC`) synced live with OS state
 * - Classic 1.0/3.1/95 bevels -> XP Luna -> Vista/7 Aero -> Win 8 Metro -> Win 10/11 Fluent
 * - `<AdaptiveDrawerLayout>` collapsible left hive tree on mobile/tablet
 * - Hex <-> Dec DWORD editor modal, String/Expand/Binary editor modal
 * - Full Menu Bar: File (Import/Export .reg via VFS & PC download, Reset),
 *   Edit (New Key/String/DWORD/Binary, Modify, Delete w/ critical guard, Rename F2,
 *   Copy Key Name, Find Ctrl+F), View (Address Bar, Status Bar, Refresh F5),
 *   Favorites (Quick OS jumps + Add to Favorites)
 * - Exports `RegMergeConfirmModal` listening to `REG_MERGE_EVENT` for `.reg` double-clicks
 * - Zero Unicode emojis — inline SVGs only.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { VFS_IDS } from '../../kernel/vfs';
import { claimTopZIndex } from '../../system/windowStackStore';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  HIVE_ORDER,
  REG_MERGE_EVENT,
  type RegMergeRequest,
  type RegistryKeyNode,
  type RegistrySearchHit,
  type RegistryValueEntry,
  type RegistryValueType,
  addRegistryFavorite,
  createRegistryKey,
  deleteRegistryKey,
  deleteRegistryValue,
  exportKeyToRegText,
  findLiveBinding,
  getRegistryKey,
  isCriticalKey,
  parseAndApplyRegText,
  parseRegText,
  removeRegistryFavorite,
  renameRegistryKey,
  renameRegistryValue,
  resetRegistryToDefaults,
  searchRegistry,
  setRegistryValue,
  syncRegistryFromLiveOs,
  useRegistryStore,
} from '../../system/registryStore';
import {
  createFile as vfsCreateFile,
  readFile as vfsReadFile,
} from '../../system/vfsStore';
import { VfsFileDialog } from '../explorer/VfsFileDialog';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

const DEFAULT_START_PATH =
  'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize';

const HiveFolderSvg: React.FC<{ open?: boolean; color?: string }> = ({
  open = false,
  color = '#F5B731',
}) => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0" aria-hidden="true">
    {open ? (
      <>
        <path d="M1.5 4h5l1.2 1.5h6.3v2H2.5L1.5 13V4z" fill={color} stroke="#785200" strokeWidth="0.9" />
        <path d="M2.6 7.5h12l-1.3 5.5H1.6l1-5.5z" fill="#FDE07E" stroke="#785200" strokeWidth="0.9" />
      </>
    ) : (
      <path d="M1.5 3.8h5l1.2 1.6h6.8v7.6h-13V3.8z" fill={color} stroke="#785200" strokeWidth="0.9" />
    )}
  </svg>
);

const RegValueSvg: React.FC<{ type: RegistryValueType }> = ({ type }) => {
  const isString = type === 'REG_SZ' || type === 'REG_EXPAND_SZ';
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="12"
        height="12"
        rx="1.5"
        fill={isString ? '#FEE2E2' : '#DBEAFE'}
        stroke={isString ? '#B91C1C' : '#1D4ED8'}
        strokeWidth="1"
      />
      <text
        x="8"
        y="11"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        fill={isString ? '#991B1B' : '#1E3A8A'}
        fontFamily="monospace"
      >
        {isString ? 'ab' : '01'}
      </text>
    </svg>
  );
};

const TreeNodeRow: React.FC<{
  name: string;
  fullPath: string;
  node: RegistryKeyNode;
  selectedPath: string;
  expanded: Set<string>;
  onToggle: (path: string) => void;
  onSelect: (path: string) => void;
  isDark: boolean;
  depth?: number;
}> = ({ name, fullPath, node, selectedPath, expanded, onToggle, onSelect, isDark, depth = 0 }) => {
  const subs = Object.entries(node.subkeys).sort(([a], [b]) => a.localeCompare(b));
  const hasChildren = subs.length > 0;
  const isOpen = expanded.has(fullPath);
  const isSelected = selectedPath.toLowerCase() === fullPath.toLowerCase();

  return (
    <div>
      <div
        role="treeitem"
        aria-expanded={hasChildren ? isOpen : undefined}
        aria-selected={isSelected}
        data-reg-key={fullPath}
        onClick={() => onSelect(fullPath)}
        className={`flex items-center gap-1 py-1 pr-2 cursor-pointer whitespace-nowrap text-[11.5px] leading-tight ${
          isSelected
            ? isDark
              ? 'bg-[#0067C0] text-white font-semibold'
              : 'bg-[#0054E3] text-white font-semibold'
            : isDark
              ? 'text-slate-200 hover:bg-white/10'
              : 'text-slate-900 hover:bg-blue-50'
        }`}
        style={{ paddingLeft: 6 + depth * 13 }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (hasChildren) onToggle(fullPath);
          }}
          aria-label={isOpen ? 'Collapse key' : 'Expand key'}
          className="w-4 h-4 inline-flex items-center justify-center shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
        >
          {hasChildren ? (
            <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5">
              {isOpen ? <path d="M2 3.5L5 6.5L8 3.5" /> : <path d="M3.5 2L6.5 5L3.5 8" />}
            </svg>
          ) : null}
        </button>
        <HiveFolderSvg open={isOpen && hasChildren} color={depth === 0 ? '#60A5FA' : '#F5B731'} />
        <span className="truncate">{name}</span>
      </div>
      {hasChildren && isOpen && (
        <div>
          {subs.map(([subName, subNode]) => (
            <TreeNodeRow
              key={subName}
              name={subName}
              fullPath={`${fullPath}\\${subName}`}
              node={subNode}
              selectedPath={selectedPath}
              expanded={expanded}
              onToggle={onToggle}
              onSelect={onSelect}
              isDark={isDark}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const RegEdit: React.FC<AppWindowProps> = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const snap = useRegistryStore();

  const is16Bit = era === '1.0' || era === '3.1';
  const is9x = era === '95';
  const isClassic = is16Bit || is9x;
  const isXp = era === 'xp';
  const isWin11 = era === '11';
  const isDark = (era === '10' || era === '11') && darkMode === 1;

  const [selectedPath, setSelectedPath] = useState<string>(DEFAULT_START_PATH);
  const [addressDraft, setAddressDraft] = useState<string>(`Computer\\${DEFAULT_START_PATH}`);
  const [selectedValName, setSelectedValName] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(
    () =>
      new Set([
        'HKEY_CURRENT_USER',
        'HKEY_CURRENT_USER\\Control Panel',
        'HKEY_CURRENT_USER\\Software',
        'HKEY_CURRENT_USER\\Software\\Microsoft',
        'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows',
        'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion',
        'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes',
        DEFAULT_START_PATH,
        'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer',
        'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced',
        'HKEY_LOCAL_MACHINE',
        'HKEY_LOCAL_MACHINE\\SOFTWARE',
        'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft',
        'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows NT',
      ]),
  );

  // Chrome & Menus
  const [openMenu, setOpenMenu] = useState<'file' | 'edit' | 'view' | 'favorites' | null>(null);
  const [showAddressBar, setShowAddressBar] = useState(true);
  const [showStatusBar, setShowStatusBar] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string>('');

  // Value editor modal
  const [editorTarget, setEditorTarget] = useState<{
    name: string;
    type: RegistryValueType;
    draft: string;
    base: 'hex' | 'dec';
    isNew?: boolean;
  } | null>(null);

  // New key / Rename modal
  const [textModal, setTextModal] = useState<{
    mode: 'new-key' | 'rename-key' | 'rename-value';
    title: string;
    initial: string;
    oldName?: string;
  } | null>(null);
  const [textModalInput, setTextModalInput] = useState('');

  // Critical key delete guard
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Find dialog
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findHits, setFindHits] = useState<RegistrySearchHit[]>([]);

  // VFS Import / Export dialogs
  const [vfsDialog, setVfsDialog] = useState<'import' | 'export' | null>(null);

  useEffect(() => {
    syncRegistryFromLiveOs();
  }, []);

  useEffect(() => {
    setAddressDraft(`Computer\\${selectedPath}`);
  }, [selectedPath]);

  const expandAncestors = useCallback((path: string) => {
    const parts = path.split('\\').filter(Boolean);
    setExpanded((prev) => {
      const next = new Set(prev);
      let acc = '';
      for (let i = 0; i < parts.length; i++) {
        acc = i === 0 ? parts[i] : `${acc}\\${parts[i]}`;
        next.add(acc);
      }
      return next;
    });
  }, []);

  const navigateTo = useCallback(
    (path: string, valueName?: string) => {
      const clean = path.replace(/^Computer\\/i, '').trim();
      const found = getRegistryKey(clean);
      if (found) {
        expandAncestors(clean);
        setSelectedPath(clean);
        setSelectedValName(valueName ?? null);
        setStatusMsg('');
      } else {
        setStatusMsg(isFa ? `کلید یافت نشد: ${clean}` : `Key not found: ${clean}`);
      }
    },
    [expandAncestors, isFa],
  );

  // Keyboard shortcuts: Ctrl+F, F5, F2, Delete
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFindOpen(true);
      } else if (e.key === 'F5' && !typing) {
        e.preventDefault();
        syncRegistryFromLiveOs();
        setStatusMsg(isFa ? 'رجیستری با وضعیت زنده سیستم همگام شد.' : 'Refreshed from live OS state.');
      } else if (e.key === 'F2' && !typing) {
        if (selectedValName) {
          setTextModal({
            mode: 'rename-value',
            title: isFa ? 'تغییر نام مقدار' : 'Rename Value',
            initial: selectedValName,
            oldName: selectedValName,
          });
          setTextModalInput(selectedValName);
        } else if (selectedPath.includes('\\')) {
          const curName = selectedPath.split('\\').pop() ?? '';
          setTextModal({
            mode: 'rename-key',
            title: isFa ? 'تغییر نام کلید' : 'Rename Key',
            initial: curName,
          });
          setTextModalInput(curName);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFa, selectedPath, selectedValName]);

  const activeKey = useMemo(() => getRegistryKey(selectedPath), [selectedPath, snap]);
  const valueEntries = useMemo(
    () => (activeKey ? Object.entries(activeKey.values).sort(([a], [b]) => a.localeCompare(b)) : []),
    [activeKey],
  );

  const toggleExpand = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const openValueEditor = (name: string, entry: RegistryValueEntry, isNew = false) => {
    const isDword = entry.type === 'REG_DWORD';
    setEditorTarget({
      name,
      type: entry.type,
      draft: isDword ? Number(entry.data).toString(16) : String(entry.data),
      base: 'hex',
      isNew,
    });
  };

  const switchEditorBase = (nextBase: 'hex' | 'dec') => {
    if (!editorTarget || editorTarget.base === nextBase) return;
    const curVal =
      editorTarget.base === 'hex'
        ? parseInt(editorTarget.draft || '0', 16)
        : parseInt(editorTarget.draft || '0', 10);
    const safe = Number.isFinite(curVal) ? curVal >>> 0 : 0;
    setEditorTarget({
      ...editorTarget,
      base: nextBase,
      draft: nextBase === 'hex' ? safe.toString(16) : String(safe),
    });
  };

  const commitEditorValue = () => {
    if (!editorTarget) return;
    const valName = editorTarget.name.trim() || '(Default)';
    let finalData: string | number = editorTarget.draft;
    if (editorTarget.type === 'REG_DWORD') {
      const parsed =
        editorTarget.base === 'hex'
          ? parseInt(editorTarget.draft.trim() || '0', 16)
          : parseInt(editorTarget.draft.trim() || '0', 10);
      finalData = Number.isFinite(parsed) ? parsed >>> 0 : 0;
    }
    const res = setRegistryValue(selectedPath, valName, {
      type: editorTarget.type,
      data: finalData,
    });
    if (res.liveApplied && res.binding) {
      const msg = isFa
        ? `تنظیم زنده سیستم اعمال شد: ${res.binding.labelFa}`
        : `Live OS binding applied: ${res.binding.labelEn}`;
      setStatusMsg(msg);
      emitOsNotification({
        title: isFa ? 'رجیستری سیستم به‌روزرسانی شد' : 'Registry Applied Live',
        body: msg,
        appName: 'Registry Editor',
        iconKind: 'system',
      });
    } else {
      setStatusMsg(isFa ? `مقدار "${valName}" ذخیره شد.` : `Saved value "${valName}".`);
    }
    setSelectedValName(valName);
    setEditorTarget(null);
  };

  const submitTextModal = () => {
    if (!textModal) return;
    const trimmed = textModalInput.trim();
    if (!trimmed) return;
    if (textModal.mode === 'new-key') {
      const res = createRegistryKey(selectedPath, trimmed);
      if (res.ok && res.path) {
        expandAncestors(res.path);
        setSelectedPath(res.path);
        setStatusMsg(isFa ? `کلید جدید ایجاد شد.` : `Created key "${trimmed}".`);
      } else if (res.error) {
        setStatusMsg(res.error);
      }
    } else if (textModal.mode === 'rename-key') {
      const res = renameRegistryKey(selectedPath, trimmed);
      if (res.ok && res.path) {
        expandAncestors(res.path);
        setSelectedPath(res.path);
      } else if (res.error) {
        setStatusMsg(res.error);
      }
    } else if (textModal.mode === 'rename-value' && textModal.oldName) {
      const res = renameRegistryValue(selectedPath, textModal.oldName, trimmed);
      if (res.ok) setSelectedValName(trimmed);
      else if (res.error) setStatusMsg(res.error);
    }
    setTextModal(null);
  };

  const handleExportDownloadPc = () => {
    const text = exportKeyToRegText(selectedPath, true);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const leaf = selectedPath.split('\\').pop() || 'registry-export';
    a.download = `${leaf.replace(/[^a-z0-9_-]/gi, '_')}.reg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMsg(isFa ? 'فایل .reg دانلود شد.' : 'Exported .reg to PC.');
    setOpenMenu(null);
  };

  const runSearch = () => {
    const hits = searchRegistry(findQuery, 60);
    setFindHits(hits);
  };

  const chromeBg = isClassic
    ? 'bg-[#C0C0C0] text-black'
    : isXp
      ? 'bg-[#ECE9D8] text-black'
      : isDark
        ? 'bg-[#1F242D] text-slate-100'
        : 'bg-[#F3F4F6] text-slate-900';

  const paneBg = isDark ? 'bg-[#171B22] text-slate-100' : 'bg-white text-slate-900';
  const borderCls = isDark ? 'border-white/12' : isClassic ? 'border-[#808080]' : 'border-slate-300';
  const btnCls = isClassic
    ? 'px-2 py-0.5 bg-[#C0C0C0] text-black border-t border-l border-white border-r border-b border-r-[#404040] border-b-[#404040] text-[11px] cursor-pointer hover:bg-[#D0D0D0]'
    : isXp
      ? 'px-2 py-0.5 bg-[#F4F3EE] text-black border border-[#003C74] rounded-sm text-[11px] cursor-pointer hover:bg-[#E5F1FB]'
      : isDark
        ? `px-2.5 py-1 bg-white/8 hover:bg-white/15 border border-white/15 text-slate-100 text-[11px] cursor-pointer ${isWin11 ? 'rounded-md' : 'rounded-sm'}`
        : `px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 text-[11px] cursor-pointer ${isWin11 ? 'rounded-md' : 'rounded-sm'}`;

  const menuItemCls = `w-full text-left px-3 py-1.5 text-[11.5px] cursor-pointer flex items-center justify-between gap-4 ${
    isDark ? 'hover:bg-[#0067C0] hover:text-white text-slate-100' : 'hover:bg-[#0054E3] hover:text-white text-slate-900'
  }`;

  const hiveSidebar = (
    <div
      role="tree"
      aria-label="Registry Hives"
      className={`w-60 shrink-0 h-full overflow-auto border-r ${borderCls} ${paneBg} py-1.5`}
    >
      <div className="px-2 pb-1 text-[10.5px] font-bold uppercase tracking-wider opacity-60">
        {isFa ? 'رایانه (Computer)' : 'Computer'}
      </div>
      {HIVE_ORDER.map((hiveName) => {
        const node = snap.hives[hiveName];
        if (!node) return null;
        return (
          <TreeNodeRow
            key={hiveName}
            name={hiveName}
            fullPath={hiveName}
            node={node}
            selectedPath={selectedPath}
            expanded={expanded}
            onToggle={toggleExpand}
            onSelect={navigateTo}
            isDark={isDark}
          />
        );
      })}
    </div>
  );

  return (
    <div
      data-testid="regedit-app"
      className={`flex flex-col h-full text-xs select-none relative ${chromeBg}`}
      onClick={() => openMenu && setOpenMenu(null)}
    >
      {/* Menu Bar */}
      <div
        className={`relative flex items-center gap-0.5 px-1.5 py-0.5 border-b ${borderCls}`}
        onClick={(e) => e.stopPropagation()}
      >
        {(
          [
            ['file', isFa ? 'فایل' : 'File'],
            ['edit', isFa ? 'ویرایش' : 'Edit'],
            ['view', isFa ? 'نمایش' : 'View'],
            ['favorites', isFa ? 'علاقه‌مندی‌ها' : 'Favorites'],
          ] as const
        ).map(([id, label]) => (
          <div key={id} className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === id ? null : id)}
              className={`px-2 py-0.5 text-[11.5px] cursor-pointer rounded-sm ${
                openMenu === id
                  ? 'bg-[#0054E3] text-white'
                  : isDark
                    ? 'hover:bg-white/10'
                    : 'hover:bg-black/8'
              }`}
            >
              {label}
            </button>
            {openMenu === id && (
              <div
                className={`absolute left-0 top-full mt-0.5 w-56 shadow-xl border z-30 py-1 ${
                  isDark ? 'bg-[#252A33] border-white/15' : 'bg-white border-slate-300'
                }`}
              >
                {id === 'file' && (
                  <>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        setVfsDialog('import');
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'درون‌ریزی فایل .reg...' : 'Import .reg from VFS...'}</span>
                    </button>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        setVfsDialog('export');
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'برون‌ریزی به VFS (.reg)...' : 'Export key to VFS (.reg)...'}</span>
                    </button>
                    <button type="button" className={menuItemCls} onClick={handleExportDownloadPc}>
                      <span>{isFa ? 'دانلود مستقیم .reg' : 'Download .reg to PC'}</span>
                    </button>
                    <div className={`my-1 border-t ${borderCls}`} />
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        resetRegistryToDefaults();
                        setStatusMsg(isFa ? 'رجیستری به حالت اولیه بازنشانی شد.' : 'Registry reset to defaults.');
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'بازنشانی رجیستری' : 'Reset Registry Defaults'}</span>
                    </button>
                  </>
                )}
                {id === 'edit' && (
                  <>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        setTextModal({
                          mode: 'new-key',
                          title: isFa ? 'ایجاد کلید جدید' : 'New Key',
                          initial: 'NewKey1',
                        });
                        setTextModalInput('NewKey1');
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'کلید جدید (New Key)' : 'New Key'}</span>
                    </button>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        openValueEditor('NewStringValue', { type: 'REG_SZ', data: '' }, true);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'مقدار رشته‌ای جدید' : 'New String Value (REG_SZ)'}</span>
                    </button>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        openValueEditor('NewDwordValue', { type: 'REG_DWORD', data: 0 }, true);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'مقدار DWORD جدید' : 'New DWORD (32-bit) Value'}</span>
                    </button>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        openValueEditor('NewBinaryValue', { type: 'REG_BINARY', data: '00 00 00 00' }, true);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'مقدار باینری جدید' : 'New Binary Value'}</span>
                    </button>
                    <div className={`my-1 border-t ${borderCls}`} />
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        try {
                          void navigator.clipboard?.writeText(selectedPath);
                        } catch {
                          /* ignore */
                        }
                        setStatusMsg(isFa ? 'مسیر کلید کپی شد.' : 'Key path copied.');
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'کپی نام کلید' : 'Copy Key Name'}</span>
                    </button>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        setFindOpen(true);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'جستجو...' : 'Find...'}</span>
                      <span className="opacity-60 text-[10px]">Ctrl+F</span>
                    </button>
                    <div className={`my-1 border-t ${borderCls}`} />
                    <button
                      type="button"
                      className={`${menuItemCls} text-red-600`}
                      onClick={() => {
                        setConfirmDeleteKey(selectedPath);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'حذف کلید جاری...' : 'Delete Current Key...'}</span>
                    </button>
                  </>
                )}
                {id === 'view' && (
                  <>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        setShowAddressBar((v) => !v);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'نوار آدرس' : 'Address Bar'}</span>
                      <span>{showAddressBar ? 'ON' : 'OFF'}</span>
                    </button>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        setShowStatusBar((v) => !v);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'نوار وضعیت' : 'Status Bar'}</span>
                      <span>{showStatusBar ? 'ON' : 'OFF'}</span>
                    </button>
                    <div className={`my-1 border-t ${borderCls}`} />
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        syncRegistryFromLiveOs();
                        setStatusMsg(isFa ? 'همگام‌سازی انجام شد.' : 'Refreshed from live OS.');
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? 'بازخوانی زنده' : 'Refresh'}</span>
                      <span className="opacity-60 text-[10px]">F5</span>
                    </button>
                  </>
                )}
                {id === 'favorites' && (
                  <>
                    <button
                      type="button"
                      className={menuItemCls}
                      onClick={() => {
                        addRegistryFavorite(selectedPath);
                        setStatusMsg(isFa ? 'به علاقه‌مندی‌ها افزوده شد.' : 'Added to Favorites.');
                        setOpenMenu(null);
                      }}
                    >
                      <span>{isFa ? '+ افزودن کلید جاری' : '+ Add Current Key'}</span>
                    </button>
                    <div className={`my-1 border-t ${borderCls}`} />
                    {snap.favorites.map((fav) => (
                      <div key={fav.id} className="flex items-center">
                        <button
                          type="button"
                          className={`${menuItemCls} flex-1 min-w-0`}
                          onClick={() => {
                            navigateTo(fav.path);
                            setOpenMenu(null);
                          }}
                        >
                          <span className="truncate">{isFa ? fav.labelFa : fav.labelEn}</span>
                        </button>
                        {!fav.id.startsWith('fav-personalize') && (
                          <button
                            type="button"
                            onClick={() => removeRegistryFavorite(fav.id)}
                            title="Remove favorite"
                            className="px-1.5 py-1 text-[10px] opacity-55 hover:opacity-100 hover:text-red-500 cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        ))}
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            className={btnCls}
            onClick={() => {
              syncRegistryFromLiveOs();
              setStatusMsg(isFa ? 'بازخوانی انجام شد.' : 'Synced.');
            }}
          >
            {isFa ? 'بازخوانی' : 'Refresh'}
          </button>
          <button type="button" className={btnCls} onClick={() => setFindOpen(true)}>
            {isFa ? 'جستجو' : 'Find'}
          </button>
        </div>
      </div>

      {/* Address Bar */}
      {showAddressBar && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateTo(addressDraft);
          }}
          className={`flex items-center gap-1.5 px-2 py-1 border-b ${borderCls}`}
        >
          <input
            type="text"
            value={addressDraft}
            onChange={(e) => setAddressDraft(e.target.value)}
            dir="ltr"
            className={`flex-1 min-w-0 px-2 py-0.5 font-mono text-[11px] border outline-none select-text ${
              isDark
                ? 'bg-[#11151B] border-white/15 text-slate-100'
                : 'bg-white border-slate-300 text-black'
            }`}
          />
          <button type="submit" className={btnCls}>
            Go
          </button>
        </form>
      )}

      {/* Main Split Area with Adaptive Drawer for Mobile */}
      <AdaptiveDrawerLayout
        era={era}
        isDark={isDark}
        isFa={isFa}
        drawerTitle={isFa ? 'درخت رجیستری' : 'Registry Hives'}
        sidebar={hiveSidebar}
        sidebarWidthClass="w-64"
      >
        <div className={`flex-1 min-h-0 overflow-auto ${paneBg}`}>
          {/* Quick toolbar strip inside inspector */}
          <div className={`flex flex-wrap items-center gap-1.5 px-2 py-1.5 border-b ${borderCls}`}>
            <button
              type="button"
              className={btnCls}
              onClick={() => openValueEditor('NewDwordValue', { type: 'REG_DWORD', data: 1 }, true)}
            >
              + DWORD
            </button>
            <button
              type="button"
              className={btnCls}
              onClick={() => openValueEditor('NewStringValue', { type: 'REG_SZ', data: '' }, true)}
            >
              + String
            </button>
            <button
              type="button"
              className={btnCls}
              onClick={() => {
                setTextModal({
                  mode: 'new-key',
                  title: isFa ? 'ایجاد کلید جدید' : 'New Key',
                  initial: 'CustomKey',
                });
                setTextModalInput('CustomKey');
              }}
            >
              + Key
            </button>
            {isCriticalKey(selectedPath) && (
              <span className="ml-auto px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                {isFa ? 'کلید حساس سیستم' : 'PROTECTED SYSTEM KEY'}
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11.5px]" dir="ltr">
              <thead
                className={`sticky top-0 border-b ${borderCls} ${
                  isDark ? 'bg-[#202631]' : 'bg-slate-100'
                }`}
              >
                <tr>
                  <th className="py-1.5 px-2.5 font-semibold">Name</th>
                  <th className="py-1.5 px-2 font-semibold w-28">Type</th>
                  <th className="py-1.5 px-2 font-semibold">Data</th>
                  <th className="py-1.5 px-2 font-semibold w-28">Actions</th>
                </tr>
              </thead>
              <tbody>
                {valueEntries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-4 text-center opacity-55 italic">
                      (Default) REG_SZ (value not set)
                    </td>
                  </tr>
                ) : (
                  valueEntries.map(([vName, vEntry]) => {
                    const binding = findLiveBinding(selectedPath, vName);
                    const isSel = selectedValName === vName;
                    return (
                      <tr
                        key={vName}
                        data-reg-val={vName}
                        onClick={() => setSelectedValName(vName)}
                        onDoubleClick={() => openValueEditor(vName, vEntry)}
                        className={`border-b ${borderCls} cursor-pointer ${
                          isSel
                            ? isDark
                              ? 'bg-[#0067C0]/30'
                              : 'bg-blue-100/80'
                            : isDark
                              ? 'hover:bg-white/5'
                              : 'hover:bg-blue-50/50'
                        }`}
                      >
                        <td className="py-1.5 px-2.5 font-mono">
                          <div className="flex items-center gap-1.5">
                            <RegValueSvg type={vEntry.type} />
                            <span className="font-medium">{vName}</span>
                            {binding && (
                              <span
                                title={isFa ? binding.labelFa : binding.labelEn}
                                className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 text-[9px] font-sans font-bold tracking-wide"
                              >
                                LIVE OS
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-1.5 px-2 font-mono opacity-75">{vEntry.type}</td>
                        <td className="py-1.5 px-2 font-mono max-w-[260px] truncate">
                          {vEntry.type === 'REG_DWORD'
                            ? `0x${(Number(vEntry.data) >>> 0).toString(16).padStart(8, '0')} (${Number(vEntry.data) >>> 0})`
                            : String(vEntry.data) || '(empty)'}
                        </td>
                        <td className="py-1.5 px-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openValueEditor(vName, vEntry);
                              }}
                              className={btnCls}
                            >
                              {isFa ? 'ویرایش' : 'Modify'}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteRegistryValue(selectedPath, vName);
                                if (selectedValName === vName) setSelectedValName(null);
                              }}
                              className={`${btnCls} text-red-600`}
                              title="Delete value"
                            >
                              ×
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </AdaptiveDrawerLayout>

      {/* Status Bar */}
      {showStatusBar && (
        <div
          className={`px-2.5 py-1 border-t ${borderCls} flex items-center justify-between gap-3 text-[11px] font-mono`}
        >
          <span className="truncate opacity-85" dir="ltr">
            Computer\{selectedPath}
          </span>
          {statusMsg && (
            <span className="shrink-0 font-sans font-semibold text-emerald-600 dark:text-emerald-400">
              {statusMsg}
            </span>
          )}
        </div>
      )}

      {/* DWORD / String / Binary Editor Modal */}
      {editorTarget && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setEditorTarget(null)}
        >
          <div
            className={`w-[360px] max-w-full border shadow-2xl p-3.5 space-y-3 ${
              isDark ? 'bg-[#252A33] text-slate-100 border-white/15' : 'bg-[#F0F0F0] text-black border-slate-500'
            } ${isWin11 ? 'rounded-xl' : ''}`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold text-xs">
              {editorTarget.type === 'REG_DWORD'
                ? isFa
                  ? 'ویرایش مقدار DWORD (۳۲-بیتی)'
                  : 'Edit DWORD (32-bit) Value'
                : isFa
                  ? 'ویرایش مقدار رشته‌ای / باینری'
                  : `Edit ${editorTarget.type} Value`}
            </div>
            <div className="space-y-2 text-[11.5px]">
              <label className="block space-y-1">
                <span className="opacity-75">{isFa ? 'نام مقدار:' : 'Value name:'}</span>
                <input
                  type="text"
                  value={editorTarget.name}
                  disabled={!editorTarget.isNew}
                  onChange={(e) => setEditorTarget({ ...editorTarget, name: e.target.value })}
                  dir="ltr"
                  className={`w-full px-2 py-1 font-mono border outline-none select-text ${
                    isDark
                      ? 'bg-[#171B22] border-white/20 text-white disabled:opacity-60'
                      : 'bg-white border-slate-400 text-black disabled:bg-slate-200'
                  }`}
                />
              </label>

              {editorTarget.type === 'REG_DWORD' && (
                <div className="flex items-center gap-4">
                  <span className="opacity-75">{isFa ? 'مبنا:' : 'Base:'}</span>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      checked={editorTarget.base === 'hex'}
                      onChange={() => switchEditorBase('hex')}
                    />
                    <span>Hexadecimal</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      checked={editorTarget.base === 'dec'}
                      onChange={() => switchEditorBase('dec')}
                    />
                    <span>Decimal</span>
                  </label>
                </div>
              )}

              <label className="block space-y-1">
                <span className="opacity-75">{isFa ? 'مقدار داده:' : 'Value data:'}</span>
                <input
                  type="text"
                  autoFocus
                  value={editorTarget.draft}
                  onChange={(e) => setEditorTarget({ ...editorTarget, draft: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && commitEditorValue()}
                  dir="ltr"
                  className={`w-full px-2 py-1 font-mono border outline-none select-text ${
                    isDark ? 'bg-[#171B22] border-white/20 text-white' : 'bg-white border-slate-400 text-black'
                  }`}
                />
              </label>
              {findLiveBinding(selectedPath, editorTarget.name) && (
                <div className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10.5px]">
                  {isFa
                    ? `تغییر این مقدار بلافاصله روی سیستم اعمال می‌شود: ${findLiveBinding(selectedPath, editorTarget.name)?.labelFa}`
                    : `Live OS binding: ${findLiveBinding(selectedPath, editorTarget.name)?.labelEn}`}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={commitEditorValue} className={`${btnCls} font-bold !px-4`}>
                OK
              </button>
              <button type="button" onClick={() => setEditorTarget(null)} className={`${btnCls} !px-4`}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Key / Rename Modal */}
      {textModal && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setTextModal(null)}
        >
          <div
            className={`w-[320px] max-w-full border shadow-2xl p-3.5 space-y-3 ${
              isDark ? 'bg-[#252A33] text-slate-100 border-white/15' : 'bg-[#F0F0F0] text-black border-slate-500'
            }`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold text-xs">{textModal.title}</div>
            <input
              type="text"
              autoFocus
              value={textModalInput}
              onChange={(e) => setTextModalInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submitTextModal()}
              dir="ltr"
              className={`w-full px-2 py-1 font-mono border outline-none select-text ${
                isDark ? 'bg-[#171B22] border-white/20 text-white' : 'bg-white border-slate-400 text-black'
              }`}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={submitTextModal} className={`${btnCls} font-bold !px-3`}>
                OK
              </button>
              <button type="button" onClick={() => setTextModal(null)} className={`${btnCls} !px-3`}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Critical Key Delete Confirmation */}
      {confirmDeleteKey && (
        <div
          className="absolute inset-0 bg-black/50 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setConfirmDeleteKey(null)}
        >
          <div
            className={`w-[360px] max-w-full border shadow-2xl p-4 space-y-3 ${
              isDark ? 'bg-[#252A33] text-slate-100 border-white/15' : 'bg-[#F0F0F0] text-black border-slate-600'
            }`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold text-xs text-red-600 dark:text-red-400">
              {isCriticalKey(confirmDeleteKey)
                ? isFa
                  ? 'هشدار جدی: کلید حساس سیستم!'
                  : 'Warning: Protected System Key'
                : isFa
                  ? 'تایید حذف کلید'
                  : 'Confirm Key Delete'}
            </div>
            <p className="text-[11px] leading-relaxed opacity-90">
              {isCriticalKey(confirmDeleteKey)
                ? isFa
                  ? 'حذف این کلید ممکن است پایداری ویندوز را در شبیه‌ساز مختل کند. مطمئن هستید؟'
                  : 'Deleting this critical system key is simulated only, but in real Windows this prevents booting. Proceed?'
                : isFa
                  ? `آیا می‌خواهید کلید زیر و تمام زیرکلیدهای آن را حذف کنید؟`
                  : 'Are you sure you want to permanently delete this key and all of its subkeys?'}
            </p>
            <div className="font-mono text-[10.5px] break-all p-1.5 bg-black/10 rounded" dir="ltr">
              {confirmDeleteKey}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const res = deleteRegistryKey(confirmDeleteKey);
                  if (res.ok) {
                    const parent = confirmDeleteKey.split('\\').slice(0, -1).join('\\');
                    if (parent) setSelectedPath(parent);
                    setStatusMsg(isFa ? 'کلید حذف شد.' : 'Key deleted.');
                  } else if (res.error) {
                    setStatusMsg(res.error);
                  }
                  setConfirmDeleteKey(null);
                }}
                className={`${btnCls} font-bold text-red-600`}
              >
                {isFa ? 'حذف' : 'Yes, Delete'}
              </button>
              <button type="button" onClick={() => setConfirmDeleteKey(null)} className={btnCls}>
                {isFa ? 'انصراف' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Find Dialog */}
      {findOpen && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setFindOpen(false)}
        >
          <div
            className={`w-[440px] max-w-full max-h-[82%] flex flex-col border shadow-2xl p-3.5 gap-2.5 ${
              isDark ? 'bg-[#252A33] text-slate-100 border-white/15' : 'bg-white text-black border-slate-400'
            }`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between font-bold text-xs">
              <span>{isFa ? 'جستجو در رجیستری' : 'Find in Registry'}</span>
              <button type="button" onClick={() => setFindOpen(false)} className={btnCls}>
                ×
              </button>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                autoFocus
                placeholder={isFa ? 'نام کلید، مقدار یا داده...' : 'Key, value name, or data...'}
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runSearch()}
                className={`flex-1 px-2 py-1 border outline-none select-text ${
                  isDark ? 'bg-[#171B22] border-white/20 text-white' : 'bg-white border-slate-400 text-black'
                }`}
              />
              <button type="button" onClick={runSearch} className={`${btnCls} font-bold`}>
                {isFa ? 'یافتن' : 'Find Next'}
              </button>
            </div>
            <div className={`flex-1 min-h-[120px] max-h-[240px] overflow-auto border ${borderCls} divide-y ${borderCls}`}>
              {findHits.length === 0 ? (
                <div className="p-3 text-[11px] opacity-60 italic text-center">
                  {isFa ? 'عبارتی جستجو کنید.' : 'Enter a query and click Find.'}
                </div>
              ) : (
                findHits.map((hit, idx) => (
                  <button
                    key={`${hit.path}-${hit.valueName ?? 'k'}-${idx}`}
                    type="button"
                    onClick={() => {
                      navigateTo(hit.path, hit.valueName);
                      setFindOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 text-[11px] cursor-pointer ${
                      isDark ? 'hover:bg-white/10' : 'hover:bg-blue-50'
                    }`}
                  >
                    <div className="font-mono text-[10.5px] opacity-75 truncate" dir="ltr">
                      {hit.path}
                    </div>
                    <div className="font-semibold truncate" dir="ltr">
                      [{hit.matchType.toUpperCase()}] {hit.preview}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* VFS Import / Export .reg Dialog */}
      {vfsDialog && (
        <VfsFileDialog
          open
          mode={vfsDialog === 'import' ? 'open' : 'save'}
          era={era}
          darkMode={isDark}
          isFa={isFa}
          initialDirId={VFS_IDS.documents}
          defaultFileName="WindowsMuseum_Backup.reg"
          filter="all"
          onCancel={() => setVfsDialog(null)}
          onConfirm={({ nodeId, parentId, fileName }) => {
            if (vfsDialog === 'import' && nodeId) {
              const raw = vfsReadFile(nodeId) ?? '';
              const res = parseAndApplyRegText(raw);
              setStatusMsg(
                isFa
                  ? `ادغام شد: ${res.appliedValues} مقدار (${res.liveAppliedCount} زنده)`
                  : `Merged ${res.appliedValues} values (${res.liveAppliedCount} live OS).`,
              );
            } else if (vfsDialog === 'export') {
              const safeName = fileName.toLowerCase().endsWith('.reg') ? fileName : `${fileName}.reg`;
              const content = exportKeyToRegText(selectedPath, true);
              vfsCreateFile(parentId, safeName, content, 'text');
              setStatusMsg(isFa ? `فایل ${safeName} ذخیره شد.` : `Saved ${safeName} to VFS.`);
            }
            setVfsDialog(null);
          }}
        />
      )}
    </div>
  );
};

/**
 * Global Confirmation Modal when double-clicking / merging a `.reg` file anywhere in the OS.
 */
export const RegMergeConfirmModal: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [req, setReq] = useState<RegMergeRequest | null>(null);
  const [modalZ, setModalZ] = useState<number>(() => claimTopZIndex());

  useEffect(() => {
    const onMerge = (e: Event) => {
      const detail = (e as CustomEvent<RegMergeRequest>).detail;
      if (detail?.content) {
        setModalZ(claimTopZIndex());
        setReq(detail);
      }
    };
    window.addEventListener(REG_MERGE_EVENT, onMerge);
    return () => window.removeEventListener(REG_MERGE_EVENT, onMerge);
  }, []);

  if (!req) return null;

  const preview = parseRegText(req.content);
  const isClassic = era === '1.0' || era === '3.1' || era === '95';

  return (
    <div
      data-testid="reg-merge-modal"
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4"
      style={{ zIndex: modalZ }}
      onPointerDown={() => setReq(null)}
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className={`w-[440px] max-w-[94vw] p-4 space-y-3 text-xs shadow-2xl border ${
          isClassic
            ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
            : 'bg-[#F8FAFC] text-slate-900 border-slate-400 rounded-xl'
        }`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-2.5">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="shrink-0 mt-0.5" aria-hidden="true">
            <path d="M12 2L22 20H2L12 2Z" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
            <path d="M12 9v5M12 16.5v1" stroke="#1E1B18" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div>
            <h3 className="font-bold text-sm">
              {isFa ? 'ویرایشگر رجیستری — تایید ادغام' : 'Registry Editor'}
            </h3>
            <p className="mt-1 text-[11.5px] leading-relaxed">
              {isFa
                ? `افزودن اطلاعات فایل "${req.fileName}" می‌تواند تنظیمات زنده سیستم را تغییر دهد (${preview.operations.length} دستور شناسایی شد). آیا می‌خواهید ادامه دهید؟`
                : `Adding information from "${req.fileName}" can unintentionally change or delete values and live OS settings (${preview.operations.length} operations parsed). Continue?`}
            </p>
          </div>
        </div>

        <div className="max-h-36 overflow-auto rounded bg-slate-900 text-emerald-300 font-mono text-[10.5px] p-2.5 whitespace-pre-wrap" dir="ltr">
          {req.content.slice(0, 900)}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            data-testid="reg-merge-confirm-btn"
            onClick={() => {
              const res = parseAndApplyRegText(req.content);
              emitOsNotification({
                title: isFa ? 'فایل رجیستری با موفقیت ادغام شد' : 'Registry Merge Complete',
                body: isFa
                  ? `${res.appliedValues} مقدار اعمال شد (${res.liveAppliedCount} تنظیم زنده سیستم).`
                  : `Applied ${res.appliedValues} value(s) (${res.liveAppliedCount} live OS setting(s)).`,
                appName: 'Registry Editor',
                iconKind: 'system',
              });
              setReq(null);
            }}
            className="px-4 py-1.5 bg-[#0067C0] hover:bg-[#0058A3] text-white font-semibold rounded cursor-pointer"
          >
            {isFa ? 'بله، ادغام کن' : 'Yes'}
          </button>
          <button
            type="button"
            onClick={() => setReq(null)}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-900 font-semibold rounded cursor-pointer"
          >
            {isFa ? 'خیر' : 'No'}
          </button>
        </div>
      </div>
    </div>
  );
};
