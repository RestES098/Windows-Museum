/**
 * Phase 5B-1: Ground-Up 9-Era Authentic Notepad
 * - Evolves authentically from Win 1.0/3.1 (16-bit Fixedsys) -> 95/XP -> Vista/7/8/10 -> Win 11 Multi-Tab Mica!
 * - 100% wired to shared VFS (`vfsStore.ts`): New, Open (VfsFileDialog), Save (Ctrl+S), Save As, Export (.txt)
 * - Per-tab Undo/Redo, Find & Replace (Ctrl+F / Ctrl+H), Go To Line (Ctrl+G), Jalali/Gregorian Time/Date (F5),
 *   Word Wrap, persistent Font & Size picker, Zoom (70%-200%), live Ln/Col/Chars Status Bar, dirty close guard.
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { VFS_IDS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { emitOsNotification } from '../../system/EraNotificationToast';
import { gregorianToJalali } from '../../system/TaskbarInteractiveFlyouts';
import { useSystemSettings } from '../../system/systemSettingsStore';
import {
  createFile as vfsCreateFile,
  exportNodeToRealPc,
  getVfsPath,
  useVfs,
  writeFile as vfsWriteFile,
} from '../../system/vfsStore';
import { VfsFileDialog } from '../explorer/VfsFileDialog';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

interface NoteTab {
  uid: string;
  fileId: string | null;
  fileName: string;
  text: string;
  dirty: boolean;
  undoStack: string[];
  redoStack: string[];
}

const PREFS_KEY = 'win_sim_notepad_prefs_v1';
const FONT_FAMILIES = [
  { id: 'Fixedsys', label: 'Fixedsys (Classic)', css: '"Courier New", "Lucida Console", monospace' },
  { id: 'Courier New', label: 'Courier New', css: '"Courier New", monospace' },
  { id: 'Lucida Console', label: 'Lucida Console', css: '"Lucida Console", monospace' },
  { id: 'Consolas', label: 'Consolas', css: 'Consolas, "Courier New", monospace' },
  { id: 'Cascadia Mono', label: 'Cascadia Mono', css: '"Cascadia Mono", Consolas, monospace' },
  { id: 'Vazirmatn', label: 'Vazirmatn (Persian)', css: 'Vazirmatn, Tahoma, sans-serif' },
];

interface NotepadPrefs {
  fontFamily: string;
  fontSize: number;
  wordWrap: boolean;
  showStatusBar: boolean;
}

function loadPrefs(defaultFont: string): NotepadPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<NotepadPrefs>;
      return {
        fontFamily: typeof p.fontFamily === 'string' ? p.fontFamily : defaultFont,
        fontSize: typeof p.fontSize === 'number' ? Math.max(11, Math.min(24, p.fontSize)) : 13,
        wordWrap: typeof p.wordWrap === 'boolean' ? p.wordWrap : true,
        showStatusBar: typeof p.showStatusBar === 'boolean' ? p.showStatusBar : true,
      };
    }
  } catch {
    /* ignore */
  }
  return { fontFamily: defaultFont, fontSize: 13, wordWrap: true, showStatusBar: true };
}

function savePrefs(prefs: NotepadPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}

let tabCounter = 1;
function makeTab(fileId: string | null, fileName: string, text: string): NoteTab {
  return {
    uid: `tab-${Date.now()}-${tabCounter++}`,
    fileId,
    fileName,
    text,
    dirty: false,
    undoStack: [],
    redoStack: [],
  };
}

function downloadRawText(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.txt') || fileName.includes('.') ? fileName : `${fileName}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const Notepad: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const { settings: sys } = useSystemSettings();
  const { nodes } = useVfs();

  const activeWindowId = useWindowManager((s) => s.activeId);
  const setTitle = useWindowManager((s) => s.setTitle);
  const closeWin = useWindowManager((s) => s.close);
  const registerCloseGuard = useWindowManager((s) => s.registerCloseGuard);
  const showMessageBox = useWindowManager((s) => s.showMessageBox);

  const isWin11 = era === '11';
  const is16Bit = era === '1.0' || era === '3.1';
  const isClassic = era === '95' || era === 'xp';
  const isModernDark = (era === '10' || era === '11') && darkMode === 1;
  const defaultFont = is16Bit || era === '95' ? 'Fixedsys' : isWin11 ? 'Cascadia Mono' : 'Consolas';

  const initialFileId = typeof props.fileId === 'string' ? props.fileId : null;
  const [tabs, setTabs] = useState<NoteTab[]>(() => {
    const node = initialFileId ? nodes[initialFileId] : undefined;
    return [makeTab(node?.id ?? null, node?.name ?? 'Untitled.txt', node?.content ?? '')];
  });
  const [activeTabUid, setActiveTabUid] = useState<string>(() => tabs[0]?.uid ?? '');
  const [prefs, setPrefs] = useState<NotepadPrefs>(() => loadPrefs(defaultFont));
  const [zoom, setZoom] = useState(100);
  const [openMenu, setOpenMenu] = useState<null | 'file' | 'edit' | 'format' | 'view' | 'help'>(null);
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [settingsPopOpen, setSettingsPopOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [findIdx, setFindIdx] = useState(0);
  const [gotoOpen, setGotoOpen] = useState(false);
  const [gotoLineDraft, setGotoLineDraft] = useState('1');
  const [dialogMode, setDialogMode] = useState<null | 'open' | 'save'>(null);
  const [cursorInfo, setCursorInfo] = useState({ ln: 1, col: 1 });
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeTab = useMemo(
    () => tabs.find((t) => t.uid === activeTabUid) ?? tabs[0],
    [tabs, activeTabUid],
  );
  const activeRef = useRef(activeTab);
  activeRef.current = activeTab;
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;

  const updatePrefs = (patch: Partial<NotepadPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  };

  useEffect(() => {
    if (!activeTab) return;
    setTitle(windowId, `${activeTab.dirty ? '*' : ''}${activeTab.fileName} - Notepad`);
  }, [windowId, activeTab?.fileName, activeTab?.dirty, setTitle]);

  useEffect(() => {
    const onOpenTab = (ev: Event) => {
      const detail = (ev as CustomEvent<{ fileId?: string }>).detail;
      const fid = typeof detail?.fileId === 'string' ? detail.fileId : null;
      if (fid) {
        const existing = tabsRef.current.find((t) => t.fileId === fid);
        if (existing) {
          setActiveTabUid(existing.uid);
          return;
        }
        const node = nodes[fid];
        if (node) {
          const nt = makeTab(node.id, node.name, node.content ?? '');
          setTabs((prev) => [...prev, nt]);
          setActiveTabUid(nt.uid);
          return;
        }
      }
      const nt = makeTab(null, 'Untitled.txt', '');
      setTabs((prev) => [...prev, nt]);
      setActiveTabUid(nt.uid);
    };
    window.addEventListener('winsim:notepad-open-tab', onOpenTab);
    return () => window.removeEventListener('winsim:notepad-open-tab', onOpenTab);
  }, [nodes]);

  const flashSaved = (label: string) => {
    setSaveToast(label);
    window.setTimeout(() => setSaveToast(null), 1600);
  };

  const patchActiveTab = useCallback(
    (updater: (tab: NoteTab) => NoteTab) => {
      setTabs((prev) => prev.map((t) => (t.uid === activeRef.current?.uid ? updater(t) : t)));
    },
    [],
  );

  const handleTextChange = (nextText: string) => {
    patchActiveTab((t) => ({
      ...t,
      undoStack: [...t.undoStack.slice(-39), t.text],
      redoStack: [],
      text: nextText,
      dirty: true,
    }));
  };

  const handleUndo = useCallback(() => {
    patchActiveTab((t) => {
      if (t.undoStack.length === 0) return t;
      const prevText = t.undoStack[t.undoStack.length - 1];
      return {
        ...t,
        text: prevText,
        undoStack: t.undoStack.slice(0, -1),
        redoStack: [...t.redoStack.slice(-39), t.text],
        dirty: true,
      };
    });
  }, [patchActiveTab]);

  const handleRedo = useCallback(() => {
    patchActiveTab((t) => {
      if (t.redoStack.length === 0) return t;
      const nextText = t.redoStack[t.redoStack.length - 1];
      return {
        ...t,
        text: nextText,
        undoStack: [...t.undoStack.slice(-39), t.text],
        redoStack: t.redoStack.slice(0, -1),
        dirty: true,
      };
    });
  }, [patchActiveTab]);

  const saveCurrentTab = useCallback((): boolean => {
    const tab = activeRef.current;
    if (!tab) return false;
    if (tab.fileId && nodes[tab.fileId]) {
      vfsWriteFile(tab.fileId, tab.text);
      patchActiveTab((t) => ({ ...t, dirty: false }));
      flashSaved(isFa ? 'ذخیره شد' : 'Saved');
      return true;
    }
    setDialogMode('save');
    return false;
  }, [isFa, nodes, patchActiveTab]);

  const confirmCloseWindow = useCallback(async (): Promise<boolean> => {
    const dirtyTabs = tabsRef.current.filter((t) => t.dirty);
    if (dirtyTabs.length === 0) return true;
    const choice = await showMessageBox({
      title: 'Notepad',
      message: isFa
        ? `آیا تغییرات ${dirtyTabs[0].fileName} ذخیره شود؟`
        : `Do you want to save changes to ${dirtyTabs[0].fileName}?`,
      icon: 'warning',
      buttons: ['Yes', 'No', 'Cancel'],
    });
    if (choice === 'No') return true;
    if (choice === 'Yes') {
      const target = dirtyTabs[0];
      if (target.fileId) {
        vfsWriteFile(target.fileId, target.text);
        return true;
      }
      setActiveTabUid(target.uid);
      setDialogMode('save');
      return false;
    }
    return false;
  }, [isFa, showMessageBox]);

  useEffect(() => {
    return registerCloseGuard(windowId, confirmCloseWindow);
  }, [windowId, registerCloseGuard, confirmCloseWindow]);

  const insertTimeDate = useCallback(() => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !sys.clock24h,
    });
    let dateStr = now.toLocaleDateString();
    if (sys.calendarType === 'jalali') {
      const j = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
      dateStr = `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`;
    }
    const stamp = `${timeStr} ${dateStr}`;
    const ta = textareaRef.current;
    const cur = activeRef.current?.text ?? '';
    const start = ta?.selectionStart ?? cur.length;
    const end = ta?.selectionEnd ?? cur.length;
    const next = cur.slice(0, start) + stamp + cur.slice(end);
    handleTextChange(next);
    window.setTimeout(() => {
      ta?.focus();
      ta?.setSelectionRange(start + stamp.length, start + stamp.length);
    }, 0);
  }, [sys.calendarType, sys.clock24h]);

  const updateCursor = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const before = ta.value.slice(0, ta.selectionStart ?? 0);
    const lines = before.split('\n');
    setCursorInfo({ ln: lines.length, col: (lines[lines.length - 1]?.length ?? 0) + 1 });
  };

  const findMatches = useMemo(() => {
    if (!findQuery || !activeTab) return [] as number[];
    const lowerText = activeTab.text.toLowerCase();
    const lowerQ = findQuery.toLowerCase();
    const hits: number[] = [];
    let pos = 0;
    while (pos <= lowerText.length) {
      const idx = lowerText.indexOf(lowerQ, pos);
      if (idx === -1) break;
      hits.push(idx);
      pos = idx + Math.max(1, lowerQ.length);
    }
    return hits;
  }, [activeTab?.text, findQuery]);

  const jumpToMatch = (idx: number) => {
    if (findMatches.length === 0 || !textareaRef.current) return;
    const wrapped = ((idx % findMatches.length) + findMatches.length) % findMatches.length;
    setFindIdx(wrapped);
    const start = findMatches[wrapped];
    textareaRef.current.focus();
    textareaRef.current.setSelectionRange(start, start + findQuery.length);
    updateCursor();
  };

  const handleReplaceOne = () => {
    if (findMatches.length === 0 || !activeTab) return;
    const wrapped = ((findIdx % findMatches.length) + findMatches.length) % findMatches.length;
    const start = findMatches[wrapped];
    const next =
      activeTab.text.slice(0, start) + replaceQuery + activeTab.text.slice(start + findQuery.length);
    handleTextChange(next);
  };

  const handleReplaceAll = () => {
    if (!findQuery || !activeTab) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const next = activeTab.text.replace(new RegExp(escaped, 'gi'), replaceQuery);
    handleTextChange(next);
  };

  const handleGoToLine = () => {
    const lineNum = Math.max(1, parseInt(gotoLineDraft, 10) || 1);
    const lines = (activeTab?.text ?? '').split('\n');
    const clamped = Math.min(lines.length, lineNum);
    let pos = 0;
    for (let i = 0; i < clamped - 1; i++) pos += lines[i].length + 1;
    setGotoOpen(false);
    window.setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(pos, pos);
      updateCursor();
    }, 0);
  };

  const handleNewTab = () => {
    if (tabs.length >= 6) return;
    const nt = makeTab(null, 'Untitled.txt', '');
    setTabs((prev) => [...prev, nt]);
    setActiveTabUid(nt.uid);
  };

  const handleCloseTab = (uid: string) => {
    if (tabs.length <= 1) {
      const nt = makeTab(null, 'Untitled.txt', '');
      setTabs([nt]);
      setActiveTabUid(nt.uid);
      return;
    }
    const idx = tabs.findIndex((t) => t.uid === uid);
    const remaining = tabs.filter((t) => t.uid !== uid);
    setTabs(remaining);
    if (activeTabUid === uid) {
      setActiveTabUid(remaining[Math.max(0, idx - 1)].uid);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeWindowId !== windowId) return;
      const key = e.key.toLowerCase();
      if (e.ctrlKey && e.shiftKey && key === 's') {
        e.preventDefault();
        setDialogMode('save');
      } else if (e.ctrlKey && key === 's') {
        e.preventDefault();
        saveCurrentTab();
      } else if (e.ctrlKey && key === 'o') {
        e.preventDefault();
        setDialogMode('open');
      } else if (e.ctrlKey && key === 'n') {
        e.preventDefault();
        if (isWin11 && tabsRef.current.length < 6) {
          handleNewTab();
        } else {
          patchActiveTab(() => makeTab(null, 'Untitled.txt', ''));
        }
      } else if (e.ctrlKey && (key === 'f' || key === 'h')) {
        e.preventDefault();
        setFindOpen(true);
      } else if (e.ctrlKey && key === 'g') {
        e.preventDefault();
        setGotoOpen(true);
      } else if (e.key === 'F5') {
        e.preventDefault();
        insertTimeDate();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeWindowId, windowId, saveCurrentTab, insertTimeDate, isWin11, patchActiveTab]);

  const fontCss = FONT_FAMILIES.find((f) => f.id === prefs.fontFamily)?.css ?? FONT_FAMILIES[0].css;
  const effectiveFontSize = Math.round((prefs.fontSize * zoom) / 100);

  const shellCls = isModernDark
    ? 'bg-[#202020] text-slate-100'
    : isClassic
      ? era === 'xp'
        ? 'bg-[#ECE9D8] text-black'
        : 'bg-[#C0C0C0] text-black'
      : is16Bit
        ? 'bg-white text-black font-mono'
        : isWin11
          ? 'bg-[#F3F3F3] text-slate-900'
          : 'bg-[#F4F6F9] text-slate-900';

  const editorCls = isModernDark
    ? 'bg-[#272727] text-slate-100'
    : 'bg-white text-black';

  const menus = is16Bit
    ? (['file', 'edit', 'format', 'help'] as const)
    : (['file', 'edit', 'format', 'view', 'help'] as const);

  return (
    <div
      data-testid="notepad-app"
      className={`flex flex-col h-full w-full min-h-0 text-xs relative select-none overflow-hidden ${shellCls}`}
      style={{ paddingBottom: 'var(--wm-kb-inset, 0px)' }}
      onPointerDown={() => {
        if (openMenu) setOpenMenu(null);
        if (settingsPopOpen) setSettingsPopOpen(false);
      }}
    >
      {/* Windows 11 Fluent 2 Multi-Tab Bar */}
      {isWin11 && (
        <div
          className={`shrink-0 flex items-center gap-1 px-2 pt-1.5 border-b overflow-x-auto ${
            isModernDark ? 'bg-[#1A1A1A] border-white/10' : 'bg-[#E9ECEF] border-black/10'
          }`}
        >
          {tabs.map((tab) => {
            const active = tab.uid === activeTab?.uid;
            return (
              <div
                key={tab.uid}
                onClick={() => setActiveTabUid(tab.uid)}
                className={`group flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-[11px] cursor-pointer max-w-[170px] shrink-0 border border-b-0 ${
                  active
                    ? isModernDark
                      ? 'bg-[#272727] border-white/15 font-semibold'
                      : 'bg-white border-black/10 font-semibold'
                    : 'bg-transparent border-transparent opacity-75 hover:opacity-100 hover:bg-black/5'
                }`}
              >
                {tab.dirty && <span className="w-1.5 h-1.5 rounded-full bg-[#0067C0] shrink-0" />}
                <span className="truncate">{tab.fileName}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseTab(tab.uid);
                  }}
                  className="w-4 h-4 rounded hover:bg-black/15 flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Close tab"
                >
                  <svg width="8" height="8" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
                    <path d="M2 2l6 6M8 2L2 8" />
                  </svg>
                </button>
              </div>
            );
          })}
          {tabs.length < 6 && (
            <button
              type="button"
              onClick={handleNewTab}
              className="w-7 h-7 rounded-md hover:bg-black/10 flex items-center justify-center shrink-0 cursor-pointer mb-0.5"
              title="New tab"
            >
              <svg width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 2v8M2 6h8" />
              </svg>
            </button>
          )}
          <div className="ms-auto flex items-center gap-1 pb-1 relative">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setSettingsPopOpen((v) => !v)}
              className="w-7 h-7 rounded-md hover:bg-black/10 flex items-center justify-center cursor-pointer"
              title="Notepad Settings"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
            {settingsPopOpen && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute end-0 top-full mt-1 w-56 p-3 rounded-xl border shadow-xl z-40 space-y-2.5 text-[11px] ${
                  isModernDark ? 'bg-[#2B2B2B] border-white/15' : 'bg-white border-black/15'
                }`}
              >
                <div className="font-bold">{isFa ? 'تنظیمات دفترچه' : 'Notepad Settings'}</div>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>{isFa ? 'شکستن خطوط' : 'Word wrap'}</span>
                  <input type="checkbox" checked={prefs.wordWrap} onChange={(e) => updatePrefs({ wordWrap: e.target.checked })} />
                </label>
                <label className="block space-y-1">
                  <span>{isFa ? 'فونت' : 'Font'}</span>
                  <select
                    value={prefs.fontFamily}
                    onChange={(e) => updatePrefs({ fontFamily: e.target.value })}
                    className="w-full px-2 py-1 border border-slate-400 rounded bg-white text-black"
                  >
                    {FONT_FAMILIES.map((f) => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span>{isFa ? `اندازه: ${prefs.fontSize}px` : `Size: ${prefs.fontSize}px`}</span>
                  <input type="range" min={11} max={24} value={prefs.fontSize} onChange={(e) => updatePrefs({ fontSize: Number(e.target.value) })} className="w-full" />
                </label>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Menu Bar */}
      <div
        className={`shrink-0 flex items-center gap-1 px-1.5 py-0.5 border-b relative z-30 ${
          isModernDark ? 'border-white/10 bg-[#202020]' : 'border-black/15'
        }`}
      >
        {menus.map((m) => (
          <div key={m} className="relative">
            <button
              type="button"
              data-notepad-menu={m}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setOpenMenu((cur) => (cur === m ? null : m))}
              className={`px-2 py-0.5 cursor-pointer capitalize rounded-sm ${
                openMenu === m ? 'bg-[#0067C0] text-white' : 'hover:bg-black/10'
              }`}
            >
              {m === 'format' && is16Bit ? 'Search' : m}
            </button>

            {openMenu === m && (
              <div
                className={`absolute start-0 top-full mt-0.5 min-w-[205px] py-1 shadow-xl border z-40 rounded-sm ${
                  isModernDark ? 'bg-[#2B2B2B] border-white/15 text-slate-100' : 'bg-white border-black/25 text-black'
                }`}
                onPointerDown={(e) => e.stopPropagation()}
              >
                {m === 'file' && (
                  <>
                    <button type="button" onClick={() => { setOpenMenu(null); if (isWin11) handleNewTab(); else patchActiveTab(() => makeTab(null, 'Untitled.txt', '')); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>{isWin11 ? 'New Tab' : 'New'}</span>
                      <span className="opacity-60">Ctrl+N</span>
                    </button>
                    <button type="button" onClick={() => { setOpenMenu(null); setDialogMode('open'); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>Open...</span>
                      <span className="opacity-60">Ctrl+O</span>
                    </button>
                    <button type="button" data-notepad-action="save" onClick={() => { setOpenMenu(null); saveCurrentTab(); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>Save</span>
                      <span className="opacity-60">Ctrl+S</span>
                    </button>
                    <button type="button" onClick={() => { setOpenMenu(null); setDialogMode('save'); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>Save As...</span>
                      <span className="opacity-60">Ctrl+Shift+S</span>
                    </button>
                    <button
                      type="button"
                      data-notepad-action="download-txt"
                      onClick={() => {
                        setOpenMenu(null);
                        if (activeTab?.fileId && nodes[activeTab.fileId]) {
                          exportNodeToRealPc(activeTab.fileId);
                        } else if (activeTab) {
                          downloadRawText(activeTab.fileName, activeTab.text);
                        }
                      }}
                      className="w-full text-start px-3 py-1 flex items-center gap-2 hover:bg-[#0067C0] hover:text-white cursor-pointer font-semibold"
                    >
                      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7">
                        <path d="M8 2v8M4.5 6.8L8 10.3l3.5-3.5M2.5 13h11" />
                      </svg>
                      <span>{isFa ? 'ذخیره روی سیستم واقعی (.txt)' : 'Download to Real PC (.txt)'}</span>
                    </button>
                    <div className="my-1 border-t border-black/15" />
                    <button type="button" onClick={() => { setOpenMenu(null); void closeWin(windowId); }} className="w-full text-start px-3 py-1 hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      Exit
                    </button>
                  </>
                )}

                {m === 'edit' && (
                  <>
                    <button type="button" onClick={() => { setOpenMenu(null); handleUndo(); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>Undo</span>
                      <span className="opacity-60">Ctrl+Z</span>
                    </button>
                    <button type="button" onClick={() => { setOpenMenu(null); handleRedo(); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>Redo</span>
                      <span className="opacity-60">Ctrl+Y</span>
                    </button>
                    <div className="my-1 border-t border-black/15" />
                    <button type="button" onClick={() => { setOpenMenu(null); setFindOpen(true); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>Find / Replace...</span>
                      <span className="opacity-60">Ctrl+F</span>
                    </button>
                    <button type="button" onClick={() => { setOpenMenu(null); setGotoOpen(true); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>Go To...</span>
                      <span className="opacity-60">Ctrl+G</span>
                    </button>
                    <button type="button" onClick={() => { setOpenMenu(null); textareaRef.current?.select(); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>Select All</span>
                      <span className="opacity-60">Ctrl+A</span>
                    </button>
                    <button type="button" onClick={() => { setOpenMenu(null); insertTimeDate(); }} className="w-full text-start px-3 py-1 flex justify-between hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span>Time/Date ({sys.calendarType === 'jalali' ? 'Jalali' : 'Greg'})</span>
                      <span className="opacity-60">F5</span>
                    </button>
                  </>
                )}

                {m === 'format' && (
                  <>
                    {is16Bit ? (
                      <button type="button" onClick={() => { setOpenMenu(null); setFindOpen(true); }} className="w-full text-start px-3 py-1 hover:bg-[#0067C0] hover:text-white cursor-pointer">
                        Find...
                      </button>
                    ) : (
                      <>
                        <button type="button" onClick={() => { updatePrefs({ wordWrap: !prefs.wordWrap }); setOpenMenu(null); }} className="w-full text-start px-3 py-1 flex items-center gap-2 hover:bg-[#0067C0] hover:text-white cursor-pointer">
                          <span className="w-3 inline-flex">{prefs.wordWrap ? '•' : ''}</span>
                          <span>Word Wrap</span>
                        </button>
                        <button type="button" onClick={() => { setFontModalOpen(true); setOpenMenu(null); }} className="w-full text-start px-3 py-1 hover:bg-[#0067C0] hover:text-white cursor-pointer">
                          Font...
                        </button>
                      </>
                    )}
                  </>
                )}

                {m === 'view' && (
                  <>
                    <button type="button" onClick={() => { setZoom((z) => Math.min(200, z + 10)); setOpenMenu(null); }} className="w-full text-start px-3 py-1 hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      Zoom In ({zoom}%)
                    </button>
                    <button type="button" onClick={() => { setZoom((z) => Math.max(70, z - 10)); setOpenMenu(null); }} className="w-full text-start px-3 py-1 hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      Zoom Out
                    </button>
                    <button type="button" onClick={() => { setZoom(100); setOpenMenu(null); }} className="w-full text-start px-3 py-1 hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      Restore Default Zoom (100%)
                    </button>
                    <button type="button" onClick={() => { updatePrefs({ showStatusBar: !prefs.showStatusBar }); setOpenMenu(null); }} className="w-full text-start px-3 py-1 flex items-center gap-2 hover:bg-[#0067C0] hover:text-white cursor-pointer">
                      <span className="w-3 inline-flex">{prefs.showStatusBar ? '•' : ''}</span>
                      <span>Status Bar</span>
                    </button>
                  </>
                )}

                {m === 'help' && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      emitOsNotification({
                        title: 'About Notepad',
                        body: 'Windows Museum · Collector\'s Edition — Shared Persistent VFS Text Editor.',
                        appName: 'Notepad',
                        iconKind: 'system',
                      });
                    }}
                    className="w-full text-start px-3 py-1 hover:bg-[#0067C0] hover:text-white cursor-pointer"
                  >
                    About Notepad
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {(activeTab?.fileName.toLowerCase().endsWith('.bat') ||
          activeTab?.fileName.toLowerCase().endsWith('.cmd')) && (
          <button
            type="button"
            onClick={() => {
              if (!activeTab) return;
              if (activeTab.fileId && nodes[activeTab.fileId]) {
                vfsWriteFile(activeTab.fileId, activeTab.text);
                patchActiveTab((t) => ({ ...t, dirty: false }));
                useWindowManager.getState().open('terminal', {
                  initialScriptPath: getVfsPath(activeTab.fileId, era),
                });
              } else {
                const created = vfsCreateFile(VFS_IDS.desktop, activeTab.fileName, activeTab.text, 'text');
                if (created) {
                  patchActiveTab((t) => ({ ...t, fileId: created.id, fileName: created.name, dirty: false }));
                  useWindowManager.getState().open('terminal', {
                    initialScriptPath: getVfsPath(created.id, era),
                  });
                }
              }
            }}
            className="ms-2 px-2.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <svg width="9" height="9" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
              <path d="M2 1.5l6.5 3.5L2 8.5z" />
            </svg>
            <span>{isFa ? 'اجرای اسکریپت' : 'Run Script'}</span>
          </button>
        )}

        {saveToast && (
          <span className="ms-auto px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold">
            {saveToast}
          </span>
        )}
      </div>

      {/* Find & Replace Bar */}
      {findOpen && (
        <div
          className={`shrink-0 px-2.5 py-1.5 border-b flex flex-wrap items-center gap-2 text-[11px] ${
            isModernDark ? 'bg-[#2B2B2B] border-white/10' : 'bg-[#F5F7FA] border-black/15'
          }`}
        >
          <input
            type="text"
            value={findQuery}
            onChange={(e) => { setFindQuery(e.target.value); setFindIdx(0); }}
            placeholder={isFa ? 'جستجو...' : 'Find...'}
            className="w-36 px-2 py-0.5 bg-white text-black border border-slate-400 rounded-sm outline-none"
            autoFocus
          />
          <input
            type="text"
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder={isFa ? 'جایگزینی...' : 'Replace...'}
            className="w-36 px-2 py-0.5 bg-white text-black border border-slate-400 rounded-sm outline-none"
          />
          <span className="font-mono text-[10px] opacity-75">
            {findMatches.length > 0 ? `${(findIdx % findMatches.length) + 1} of ${findMatches.length}` : '0 of 0'}
          </span>
          <button type="button" onClick={() => jumpToMatch(findIdx + 1)} className="px-2 py-0.5 border border-black/25 rounded-sm hover:bg-black/10 cursor-pointer">
            Next
          </button>
          <button type="button" onClick={handleReplaceOne} className="px-2 py-0.5 border border-black/25 rounded-sm hover:bg-black/10 cursor-pointer">
            Replace
          </button>
          <button type="button" onClick={handleReplaceAll} className="px-2 py-0.5 bg-[#0067C0] text-white rounded-sm cursor-pointer">
            Replace All
          </button>
          <button type="button" onClick={() => setFindOpen(false)} className="ms-auto px-1.5 py-0.5 hover:bg-black/10 rounded-sm cursor-pointer">
            ×
          </button>
        </div>
      )}

      {/* Go To Line Bar */}
      {gotoOpen && (
        <div
          className={`shrink-0 px-2.5 py-1.5 border-b flex items-center gap-2 text-[11px] ${
            isModernDark ? 'bg-[#2B2B2B] border-white/10' : 'bg-[#F5F7FA] border-black/15'
          }`}
        >
          <span>{isFa ? 'برو به خط:' : 'Line number:'}</span>
          <input
            type="number"
            min={1}
            value={gotoLineDraft}
            onChange={(e) => setGotoLineDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleGoToLine()}
            className="w-20 px-2 py-0.5 bg-white text-black border border-slate-400 rounded-sm"
            autoFocus
          />
          <button type="button" onClick={handleGoToLine} className="px-2.5 py-0.5 bg-[#0067C0] text-white rounded-sm cursor-pointer">
            Go To
          </button>
          <button type="button" onClick={() => setGotoOpen(false)} className="px-2 py-0.5 hover:bg-black/10 rounded-sm cursor-pointer">
            Cancel
          </button>
        </div>
      )}

      {/* Font Picker Modal */}
      {fontModalOpen && (
        <div className="absolute inset-0 bg-black/35 flex items-center justify-center p-3 z-50">
          <div className={`w-72 p-4 rounded-lg border shadow-2xl space-y-3 text-xs ${isModernDark ? 'bg-[#2B2B2B] border-white/15' : 'bg-white text-black border-slate-400'}`}>
            <div className="font-bold">{isFa ? 'انتخاب فونت دفترچه' : 'Font'}</div>
            <select
              value={prefs.fontFamily}
              onChange={(e) => updatePrefs({ fontFamily: e.target.value })}
              className="w-full px-2 py-1 border border-slate-400 rounded bg-white text-black"
            >
              {FONT_FAMILIES.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
            <label className="block space-y-1">
              <span>Size: {prefs.fontSize}px</span>
              <input type="range" min={11} max={24} value={prefs.fontSize} onChange={(e) => updatePrefs({ fontSize: Number(e.target.value) })} className="w-full" />
            </label>
            <div className="p-2 border border-black/15 bg-slate-50 text-black truncate" style={{ fontFamily: fontCss, fontSize: prefs.fontSize }}>
              AaBbYyZz 0123 — سلام!
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setFontModalOpen(false)} className="px-4 py-1 bg-[#0067C0] text-white rounded cursor-pointer">
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editor Textarea */}
      <textarea
        ref={textareaRef}
        value={activeTab?.text ?? ''}
        onChange={(e) => {
          handleTextChange(e.target.value);
          updateCursor();
        }}
        onClick={updateCursor}
        onKeyUp={updateCursor}
        wrap={prefs.wordWrap ? 'soft' : 'off'}
        spellCheck={false}
        style={{ fontFamily: fontCss, fontSize: effectiveFontSize }}
        className={`flex-1 min-h-0 w-full p-3 leading-relaxed outline-none resize-none select-text ${editorCls}`}
      />

      {/* Status Bar */}
      {prefs.showStatusBar && (
        <div
          dir="ltr"
          className={`shrink-0 px-3 py-1 border-t flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono ${
            isModernDark ? 'bg-[#1A1A1A] border-white/10 text-slate-300' : 'bg-black/[0.04] border-black/15 text-slate-700'
          }`}
        >
          <span>
            Ln {cursorInfo.ln}, Col {cursorInfo.col} | {(activeTab?.text ?? '').length} chars
          </span>
          <div className="flex items-center gap-3">
            <span>{zoom}%</span>
            <span>Windows (CRLF)</span>
            <span>UTF-8</span>
          </div>
        </div>
      )}

      {/* Common VFS Open / Save As Dialog */}
      <VfsFileDialog
        open={dialogMode !== null}
        mode={dialogMode ?? 'open'}
        era={era}
        darkMode={darkMode === 1}
        isFa={isFa}
        initialDirId={VFS_IDS.documents}
        defaultFileName={activeTab?.fileName ?? 'Untitled.txt'}
        filter="text"
        onCancel={() => setDialogMode(null)}
        onConfirm={(res) => {
          const curMode = dialogMode;
          setDialogMode(null);
          if (curMode === 'open' && res.nodeId) {
            const node = nodes[res.nodeId];
            if (node) {
              patchActiveTab(() => makeTab(node.id, node.name, node.content ?? ''));
            }
          } else if (curMode === 'save') {
            if (res.nodeId) {
              vfsWriteFile(res.nodeId, activeTab?.text ?? '');
              patchActiveTab((t) => ({ ...t, fileId: res.nodeId ?? null, fileName: res.fileName, dirty: false }));
            } else {
              const created = vfsCreateFile(res.parentId, res.fileName, activeTab?.text ?? '', 'text');
              if (created) {
                patchActiveTab((t) => ({ ...t, fileId: created.id, fileName: created.name, dirty: false }));
              }
            }
            flashSaved(isFa ? 'ذخیره شد' : 'Saved');
          }
        }}
      />
    </div>
  );
};
