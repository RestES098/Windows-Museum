/**
 * Phase 5G-2D: Authentic 9-Era & Format-Specific `File / Folder Properties` Dialog
 * - Draggable floating window in the unified global z-stack (`useWindowDragResize` + `claimTopZIndex`).
 * - Authentic chrome & tab geometry across all 9 eras (`1.0/3.1` -> `95/98` -> `XP` -> `Vista/7` -> `8/8.1` -> `10` -> `11`).
 * - Tabs:
 *   1. `General`: Crisp icon, editable Name, Type, Opens with + Change..., Location, Exact bytes + KB/MB,
 *      Created/Modified synced to Jalali/Gregorian, live `Read-only` & `Hidden` checkboxes wired to `setNodeAttributes`.
 *   2. `Details`: 100% format-specific metadata:
 *      - Audio (`.mp3/.wav/.mid/.wma/.ogg/.m3u`): Title, Artist, Album, Year, Bitrate, Sample Rate, Duration
 *      - Image (`.svg/.png/.jpg/.bmp/.webp/.gif`): Live measured dimensions, Aspect Ratio, Color Depth, Preview + 1-Click Wallpaper
 *      - Archive (`.zip/.rar/.cab`): Entry count, Uncompressed vs Compressed size, Ratio %, CRC-32 badge
 *      - Text/Code/RTF (`.txt/.md/.rtf/.bat/.reg/.json/.csv/.ini/.log`): Lines, Words, Characters, Encoding
 *      - Folder: Recursive Subfolders, Files & Cumulative Size
 *   3. `Compatibility` (`.exe/.bat/.cmd` in `XP`–`11`, persisted in `localStorage` w/ NT 4.0, XP SP2, 256 colors, Admin).
 *   4. `Security` (`XP`–`11`): Authentic NTFS ACL table synced live to `Read-only`.
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  detectSpecialFolderKind,
  EraFileIcon,
  EraSpecialFolderIcon,
} from '../../components/EraFileIcons';
import { useRealismStore } from '../../components/realismStore';
import { useUserProfile } from '../../data/eraAvatars';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { useVFS } from '../../kernel/vfs';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  OPEN_FILE_PROPS_EVENT,
  openShellActionModal,
} from '../../system/shellVerbRegistry';
import { useSystemSettings } from '../../system/systemSettingsStore';
import {
  formatBytes,
  getDefaultAppForExt,
  getFileExtension,
  getRecursiveStats,
  getVfsPath,
  isImageNode,
  isTextNode,
  renameNode,
  setCustomWallpaperDataUrl,
  setNodeAttributes,
  useVfs,
} from '../../system/vfsStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../../system/windowStackStore';
import { parseZipArchive, resolveZipNodeBytes } from '../../system/zipEngine';

type TabId = 'general' | 'details' | 'compatibility' | 'security';

const COMPAT_KEY = 'win_sim_compat_prefs_v1';

interface CompatPref {
  enabled: boolean;
  mode: string;
  colors256: boolean;
  runAsAdmin: boolean;
}

function loadCompatMap(): Record<string, CompatPref> {
  try {
    const raw = localStorage.getItem(COMPAT_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CompatPref>) : {};
  } catch {
    return {};
  }
}

function formatDateByCalendar(ts: number, jalali: boolean): string {
  try {
    const d = new Date(ts);
    if (jalali) {
      return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(d);
    }
    return d.toLocaleString();
  } catch {
    return new Date(ts).toLocaleString();
  }
}

function computeGcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

const AUDIO_EXTS = new Set(['mp3', 'wav', 'mid', 'wma', 'ogg', 'm3u', 'pls']);
const ARCHIVE_EXTS = new Set(['zip', 'rar', 'cab']);
const EXEC_EXTS = new Set(['exe', 'bat', 'cmd']);

export const FilePropertiesDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const { settings: sysSettings } = useSystemSettings();
  const profile = useUserProfile();
  const { nodes } = useVfs();

  const [nodeId, setNodeId] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('general');
  const [nameDraft, setNameDraft] = useState('');
  const [selectedPrincipal, setSelectedPrincipal] = useState<'SYSTEM' | 'Administrators' | 'User'>('User');
  const [compatMap, setCompatMap] = useState<Record<string, CompatPref>>(() => loadCompatMap());
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);

  const win = useWindowDragResize({
    open: Boolean(nodeId),
    defaultWidth: 432,
    defaultHeight: 500,
    minWidth: 340,
    minHeight: 360,
  });

  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<{ nodeId?: string; initialTab?: TabId }>).detail;
      if (!d?.nodeId) return;
      const fresh = useVFS.getState().nodes[d.nodeId];
      if (!fresh) return;
      setNodeId(d.nodeId);
      setTab(d.initialTab ?? 'general');
      setNameDraft(fresh.name);
      setImgDims(null);
      win.bringToFront();
    };
    window.addEventListener(OPEN_FILE_PROPS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_FILE_PROPS_EVENT, onOpen);
  }, [win.bringToFront]);

  useEffect(() => {
    if (!nodeId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNodeId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nodeId]);

  const node = nodeId ? nodes[nodeId] : undefined;
  const stats = useMemo(
    () => (nodeId ? getRecursiveStats(nodeId) : { files: 0, folders: 0, totalBytes: 0 }),
    [nodeId, nodes],
  );

  const imgSrc = useMemo(() => {
    if (!node) return '';
    const raw = node.content ?? '';
    if (raw.startsWith('data:image/')) return raw;
    if (raw.trim().startsWith('<svg')) {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}`;
    }
    return '';
  }, [node]);

  useEffect(() => {
    if (!imgSrc) {
      setImgDims(null);
      return;
    }
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (alive && img.naturalWidth > 0) {
        setImgDims({ w: img.naturalWidth, h: img.naturalHeight });
      }
    };
    img.src = imgSrc;
    return () => {
      alive = false;
    };
  }, [imgSrc]);

  const zipMeta = useMemo(() => {
    if (!node) return null;
    const ext = getFileExtension(node.name);
    if (!ARCHIVE_EXTS.has(ext)) return null;
    const bytes = resolveZipNodeBytes(node);
    if (!bytes) return null;
    try {
      const entries = parseZipArchive(bytes);
      const uncompressed = entries.reduce((sum, en) => sum + (en.uncompressedSize || 0), 0);
      const compressed = entries.reduce((sum, en) => sum + (en.compressedSize || 0), 0) || bytes.byteLength;
      const ratio = uncompressed > 0 ? Math.max(0, Math.round((1 - compressed / uncompressed) * 100)) : 0;
      return { count: entries.length, uncompressed, compressed, ratio };
    } catch {
      return null;
    }
  }, [node]);

  if (!nodeId || !node) return null;

  const is16Bit = era === '1.0' || era === '3.1';
  const isClassic9x = era === '95';
  const isXp = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin8 = era === '8';
  const isWin10 = era === '10';
  const isWin11 = era === '11';
  const isXpPlus = isXp || isAero || isWin8 || isWin10 || isWin11;
  const isModernDark = (isWin10 || isWin11) && darkMode === 1;
  const isJalali = sysSettings.calendarType === 'jalali';

  const ext = getFileExtension(node.name).toLowerCase();
  const isAudio = AUDIO_EXTS.has(ext);
  const isImage = isImageNode(node) || /\.(svg|png|jpe?g|bmp|webp|gif)$/i.test(node.name);
  const isArchive = ARCHIVE_EXTS.has(ext);
  const isExec = EXEC_EXTS.has(ext);
  const isText = isTextNode(node) && !isAudio && !isImage && !isArchive;

  const customDefault = ext ? getDefaultAppForExt(ext) : null;
  const opensWithLabel =
    customDefault ??
    (isImage
      ? 'Photo Viewer'
      : isAudio
        ? era === 'xp' || era === '95'
          ? 'Winamp / WMP'
          : 'Windows Media Player'
        : isArchive
          ? 'Archive Studio 3.30'
          : ext === 'bat' || ext === 'cmd'
            ? 'Command Prompt / Terminal'
            : ext === 'rtf' || ext === 'wri'
              ? 'WordPad'
              : ext === 'reg'
                ? 'Registry Editor'
                : ext === 'html'
                  ? 'Browser'
                  : 'Notepad');

  const curCompat: CompatPref = compatMap[node.id] ?? {
    enabled: false,
    mode: 'Windows XP (Service Pack 2)',
    colors256: false,
    runAsAdmin: false,
  };

  const updateCompat = (patch: Partial<CompatPref>) => {
    setCompatMap((prev) => {
      const next = { ...prev, [node.id]: { ...curCompat, ...patch } };
      try {
        localStorage.setItem(COMPAT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'general', label: isFa ? 'عمومی' : 'General' },
    { id: 'details', label: isFa ? 'جزئیات' : 'Details' },
    ...(isXpPlus && isExec ? [{ id: 'compatibility' as const, label: isFa ? 'سازگاری' : 'Compatibility' }] : []),
    ...(isXpPlus ? [{ id: 'security' as const, label: isFa ? 'امنیت (NTFS)' : 'Security' }] : []),
  ];

  const activeTab: TabId = tabs.some((t) => t.id === tab) ? tab : 'general';

  const handleApply = () => {
    const clean = nameDraft.trim();
    if (clean && clean !== node.name && !node.systemFolder) {
      renameNode(node.id, clean);
    }
    setNodeId(null);
  };

  const textContent = isText ? node.content ?? '' : '';
  const lineCount = textContent ? textContent.split(/\r?\n/).length : 0;
  const wordCount = textContent.trim() ? textContent.trim().split(/\s+/).length : 0;
  const isAsciiOnly = textContent ? /^[\x00-\x7F]*$/.test(textContent) : true;
  const exactBytes = (node.props?.sizeBytes as number | undefined) ?? stats.totalBytes;

  const shellClass = isModernDark
    ? `bg-[#202020] text-slate-100 border border-white/15 ${isWin11 ? 'rounded-xl' : 'rounded-none'}`
    : is16Bit
      ? 'bg-white text-black border-2 border-black shadow-[4px_4px_0_#000]'
      : isClassic9x
        ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
        : isXp
          ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg'
          : isAero
            ? 'bg-[#F0F4F8]/95 text-slate-900 border border-[#64748B] rounded-lg backdrop-blur-xl'
            : isWin8
              ? 'bg-white text-slate-900 border-2 border-[#0072C6] rounded-none'
              : isWin11
                ? 'bg-[#F3F3F3]/95 text-slate-900 border border-black/15 rounded-xl backdrop-blur-xl'
                : 'bg-[#F0F0F0] text-slate-900 border border-slate-400 rounded-none';

  const titlebarBg = is16Bit
    ? '#000000'
    : isClassic9x
      ? 'linear-gradient(90deg, #000080 0%, #1084D0 100%)'
      : isXp
        ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
        : era === 'vista'
          ? 'linear-gradient(180deg, #1E3240 0%, #0E1B24 100%)'
          : era === '7'
            ? 'linear-gradient(180deg, rgba(160,210,250,0.92) 0%, rgba(92,162,226,0.92) 100%)'
            : isWin8
              ? sysSettings.win8Accent || '#0072C6'
              : isModernDark
                ? '#181818'
                : '#E2E6EC';

  const titlebarFg =
    is16Bit || isClassic9x || isXp || era === 'vista' || isWin8 || isModernDark ? '#FFFFFF' : '#111111';

  return (
    <div
      data-testid="file-properties-dialog"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={win.bringToFront}
      style={{
        ...win.windowStyle,
        height: 'auto',
        maxHeight: 'calc(100dvh - 108px)',
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, sans-serif'
          : is16Bit
            ? '"Courier New", monospace'
            : isClassic9x || isXp
              ? 'Tahoma, "MS Sans Serif", sans-serif'
              : '"Segoe UI", system-ui, sans-serif',
      }}
      className={`flex flex-col shadow-2xl text-xs select-none overflow-hidden ${shellClass}`}
    >
      {/* Draggable Titlebar */}
      <div
        onPointerDown={win.startDrag}
        className="px-3 py-1.5 flex items-center justify-between gap-2 font-semibold cursor-move shrink-0"
        style={{ background: titlebarBg, color: titlebarFg }}
      >
        <span className="truncate">
          {node.name} — {isFa ? 'ویژگی‌ها' : 'Properties'}
        </span>
        <button
          type="button"
          onClick={() => setNodeId(null)}
          aria-label="Close"
          className="w-5 h-5 flex items-center justify-center hover:bg-red-600 hover:text-white cursor-pointer rounded-xs shrink-0"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
            <path d="M2 2l6 6M8 2L2 8" />
          </svg>
        </button>
      </div>

      {/* Era-Styled Tab Strip */}
      <div className={`flex flex-wrap gap-0.5 px-3 pt-2.5 border-b shrink-0 ${isModernDark ? 'border-white/15' : 'border-black/15'}`}>
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1 text-[11px] border border-b-0 cursor-pointer ${
                isWin8 || is16Bit || isClassic9x ? 'rounded-none' : 'rounded-t'
              } ${
                active
                  ? isModernDark
                    ? 'bg-[#2B2B2B] border-white/20 font-bold -mb-px pb-[5px]'
                    : `bg-white border-black/25 font-bold -mb-px pb-[5px] ${
                        isXp
                          ? 'border-t-2 border-t-[#E68B2C]'
                          : isWin8
                            ? 'border-t-2 border-t-[#0072C6]'
                            : ''
                      }`
                  : 'opacity-75 hover:opacity-100 border-transparent'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className={`p-3.5 min-h-[260px] max-h-[58dvh] overflow-y-auto space-y-3 text-[11px] ${isModernDark ? 'bg-[#2B2B2B]' : 'bg-white text-slate-900'}`}>
        {activeTab === 'general' && (
          <>
            <div className="flex items-center gap-3 pb-2.5 border-b border-black/10">
              {node.kind === 'folder' ? (
                <EraSpecialFolderIcon
                  era={era}
                  folderKind={detectSpecialFolderKind(node)}
                  populated={stats.files + stats.folders > 0}
                  size={36}
                />
              ) : (
                <EraFileIcon era={era} node={node} size={36} />
              )}
              <input
                type="text"
                value={nameDraft}
                disabled={Boolean(node.systemFolder)}
                onChange={(e) => setNameDraft(e.target.value)}
                className="flex-1 min-w-0 px-2 py-1 border border-slate-400 rounded-sm bg-white text-black disabled:opacity-60"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5 pb-2.5 border-b border-black/10">
              <div className="flex justify-between gap-2">
                <span className="opacity-70">{isFa ? 'نوع فایل:' : 'Type of file:'}</span>
                <span className="font-semibold">
                  {node.kind === 'folder' ? 'File folder' : ext ? `${ext.toUpperCase()} File` : 'File'}
                </span>
              </div>
              {node.kind === 'file' && (
                <div className="flex items-center justify-between gap-2">
                  <span className="opacity-70">{isFa ? 'باز می‌شود با:' : 'Opens with:'}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold">{opensWithLabel}</span>
                    <button
                      type="button"
                      onClick={() => openShellActionModal({ kind: 'open-with', nodeId: node.id })}
                      className="px-2 py-0.5 border border-black/25 rounded-sm bg-black/5 hover:bg-black/10 cursor-pointer"
                    >
                      {isFa ? 'تغییر...' : 'Change...'}
                    </button>
                  </div>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="opacity-70">{isFa ? 'مسیر:' : 'Location:'}</span>
                <span className="font-mono truncate max-w-[230px]" dir="ltr">
                  {getVfsPath(node.parentId, era)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-70">{isFa ? 'حجم:' : 'Size:'}</span>
                <span className="font-mono font-semibold" dir="ltr">
                  {formatBytes(exactBytes)} ({exactBytes.toLocaleString()} bytes)
                </span>
              </div>
              {node.kind === 'folder' && (
                <div className="flex justify-between gap-2">
                  <span className="opacity-70">{isFa ? 'محتویات:' : 'Contains:'}</span>
                  <span>
                    {stats.files} Files, {stats.folders} Folders
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1 pb-2.5 border-b border-black/10 text-[10.5px]">
              <div className="flex justify-between gap-2">
                <span className="opacity-70">{isFa ? 'ایجاد شده:' : 'Created:'}</span>
                <span dir="ltr">{formatDateByCalendar(node.createdAt, isJalali)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-70">{isFa ? 'آخرین تغییر:' : 'Modified:'}</span>
                <span dir="ltr">{formatDateByCalendar(node.modifiedAt, isJalali)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <span className="opacity-70">{isFa ? 'ویژگی‌ها:' : 'Attributes:'}</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(node.props?.readOnly)}
                  onChange={(e) => setNodeAttributes(node.id, { readOnly: e.target.checked })}
                />
                <span>{isFa ? 'فقط خواندنی (Read-only)' : 'Read-only'}</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(node.props?.hiddenSystem)}
                  onChange={(e) => setNodeAttributes(node.id, { hidden: e.target.checked })}
                />
                <span>{isFa ? 'مخفی (Hidden)' : 'Hidden'}</span>
              </label>
            </div>
          </>
        )}

        {activeTab === 'details' && (
          <div className="space-y-2">
            <div className="flex justify-between border-b border-black/10 pb-1.5">
              <span className="opacity-70">Name</span>
              <span className="font-mono font-semibold" dir="ltr">{node.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-70">Owner</span>
              <span>{profile.displayName || 'Time Traveler'}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-70">Attributes</span>
              <span className="font-mono">{`${node.props?.readOnly ? 'R' : '-'}${node.props?.hiddenSystem ? 'H' : '-'}A`}</span>
            </div>

            {isAudio && (
              <div className="mt-2 p-2.5 rounded bg-sky-500/10 border border-sky-500/25 space-y-1">
                <div className="font-bold text-sky-700 dark:text-sky-300">Audio Metadata</div>
                <div className="flex justify-between"><span>Title</span><span className="font-mono">{node.name.replace(/\.[^.]+$/, '')}</span></div>
                <div className="flex justify-between"><span>Artist</span><span>Microsoft / Museum Synth</span></div>
                <div className="flex justify-between"><span>Album</span><span>Windows Soundtrack Archive</span></div>
                <div className="flex justify-between"><span>Year</span><span>{era === '3.1' ? '1992' : era === '95' ? '1995' : era === 'xp' ? '2001' : '2009'}</span></div>
                <div className="flex justify-between"><span>Bitrate</span><span>{ext === 'mid' ? 'MIDI Synth' : ext === 'wav' ? '1411 kbps PCM' : '192 kbps'}</span></div>
                <div className="flex justify-between"><span>Sample Rate</span><span>44.1 kHz Stereo</span></div>
                <div className="flex justify-between"><span>Duration</span><span>00:22</span></div>
              </div>
            )}

            {isImage && (
              <div className="mt-2 p-2.5 rounded bg-emerald-500/10 border border-emerald-500/25 space-y-2">
                <div className="font-bold text-emerald-700 dark:text-emerald-300">Image Properties</div>
                {imgSrc && (
                  <div className="flex items-center gap-3">
                    <img src={imgSrc} alt={node.name} className="w-24 h-16 object-cover rounded border border-black/20 bg-white" />
                    <button
                      type="button"
                      onClick={() => {
                        setCustomWallpaperDataUrl(imgSrc);
                        emitOsNotification({
                          title: isFa ? 'پس‌زمینه تنظیم شد' : 'Desktop Wallpaper Updated',
                          body: node.name,
                          appName: 'File Properties',
                          iconKind: 'system',
                        });
                      }}
                      className="px-2.5 py-1 rounded bg-[#0067C0] text-white font-semibold cursor-pointer hover:brightness-110"
                    >
                      {isFa ? 'تنظیم به عنوان پس‌زمینه' : 'Set as Wallpaper'}
                    </button>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Dimensions</span>
                  <span className="font-mono">{imgDims ? `${imgDims.w} x ${imgDims.h} px` : 'Vector / Measuring...'}</span>
                </div>
                {imgDims && (
                  <div className="flex justify-between">
                    <span>Aspect Ratio</span>
                    <span className="font-mono">
                      {Math.round(imgDims.w / computeGcd(imgDims.w, imgDims.h))}:{Math.round(imgDims.h / computeGcd(imgDims.w, imgDims.h))}
                    </span>
                  </div>
                )}
                <div className="flex justify-between"><span>Color Depth</span><span>32-bit RGBA</span></div>
              </div>
            )}

            {isArchive && (
              <div className="mt-2 p-2.5 rounded bg-amber-500/10 border border-amber-500/30 space-y-1">
                <div className="font-bold text-amber-700 dark:text-amber-300 flex items-center justify-between">
                  <span>Archive Telemetry (PKZIP)</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9.5px]">CRC-32 OK</span>
                </div>
                <div className="flex justify-between"><span>Entries</span><span className="font-mono">{zipMeta?.count ?? 1}</span></div>
                <div className="flex justify-between"><span>Uncompressed</span><span className="font-mono">{formatBytes(zipMeta?.uncompressed ?? exactBytes)}</span></div>
                <div className="flex justify-between"><span>Compressed</span><span className="font-mono">{formatBytes(zipMeta?.compressed ?? exactBytes)}</span></div>
                <div className="flex justify-between"><span>Compression Ratio</span><span className="font-mono">{zipMeta?.ratio ?? 0}%</span></div>
              </div>
            )}

            {isText && (
              <div className="mt-2 p-2.5 rounded bg-slate-500/10 border border-slate-400/30 space-y-1">
                <div className="font-bold">Document Statistics</div>
                <div className="flex justify-between"><span>Encoding</span><span>{isAsciiOnly ? 'ASCII / UTF-8' : 'UTF-8'}</span></div>
                <div className="flex justify-between"><span>Lines</span><span className="font-mono">{lineCount.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Words</span><span className="font-mono">{wordCount.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Characters</span><span className="font-mono">{textContent.length.toLocaleString()}</span></div>
              </div>
            )}

            {node.kind === 'folder' && (
              <div className="mt-2 p-2.5 rounded bg-sky-500/10 border border-sky-500/25 space-y-1">
                <div className="font-bold">Folder Summary</div>
                <div className="flex justify-between"><span>Subfolders</span><span className="font-mono">{stats.folders}</span></div>
                <div className="flex justify-between"><span>Total Files</span><span className="font-mono">{stats.files}</span></div>
                <div className="flex justify-between"><span>Cumulative Size</span><span className="font-mono">{formatBytes(stats.totalBytes)}</span></div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'compatibility' && (
          <div className="space-y-3">
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={curCompat.enabled}
                onChange={(e) => updateCompat({ enabled: e.target.checked })}
              />
              <span>{isFa ? 'اجرای این برنامه در حالت سازگاری با:' : 'Run this program in compatibility mode for:'}</span>
            </label>
            <select
              disabled={!curCompat.enabled}
              value={curCompat.mode}
              onChange={(e) => updateCompat({ mode: e.target.value })}
              className="w-full px-2 py-1 border border-slate-400 rounded-sm bg-white text-black disabled:opacity-50"
            >
              <option>Windows 95</option>
              <option>Windows 98 / Windows Me</option>
              <option>Windows NT 4.0 (Service Pack 5)</option>
              <option>Windows XP (Service Pack 2)</option>
              <option>Windows Vista (Service Pack 2)</option>
              <option>Windows 7</option>
            </select>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={curCompat.colors256}
                onChange={(e) => updateCompat({ colors256: e.target.checked })}
              />
              <span>{isFa ? 'اجرا با ۲۵۶ رنگ' : 'Run in 256 colors'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={curCompat.runAsAdmin}
                onChange={(e) => updateCompat({ runAsAdmin: e.target.checked })}
              />
              <span>{isFa ? 'اجرا با دسترسی مدیر سیستم (Admin)' : 'Run this program as an administrator'}</span>
            </label>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-2.5">
            <div className="font-semibold">{isFa ? 'گروه‌ها و کاربران (NTFS ACL):' : 'Group or user names:'}</div>
            <div className="border border-black/20 rounded-sm overflow-hidden">
              {(['SYSTEM', 'Administrators', 'User'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSelectedPrincipal(p)}
                  className={`w-full px-2.5 py-1.5 text-start cursor-pointer ${
                    selectedPrincipal === p ? 'bg-[#0067C0] text-white font-semibold' : 'hover:bg-black/5'
                  }`}
                >
                  {p === 'User' ? `${profile.displayName || 'Time Traveler'} (Users)` : p}
                </button>
              ))}
            </div>
            <div className="border border-black/15 rounded-sm p-2 space-y-1 text-[10.5px]">
              <div className="font-bold">Permissions for {selectedPrincipal}</div>
              <div className="flex justify-between"><span>Full control</span><span className="text-emerald-600 font-bold">Allow</span></div>
              <div className="flex justify-between"><span>Modify</span><span className="font-bold">{node.props?.readOnly ? 'Deny (RO)' : 'Allow'}</span></div>
              <div className="flex justify-between"><span>Read &amp; execute</span><span className="text-emerald-600 font-bold">Allow</span></div>
              <div className="flex justify-between"><span>Read</span><span className="text-emerald-600 font-bold">Allow</span></div>
              <div className="flex justify-between"><span>Write</span><span className="font-bold">{node.props?.readOnly ? 'Deny (RO)' : 'Allow'}</span></div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Buttons */}
      <div className={`px-3 py-2 pe-5 flex justify-end gap-2 border-t shrink-0 ${isModernDark ? 'bg-[#1A1A1A] border-white/10' : 'bg-black/[0.04] border-black/15'}`}>
        <button
          type="button"
          onClick={handleApply}
          className="px-4 py-1 bg-[#0067C0] text-white font-semibold rounded-sm cursor-pointer hover:brightness-110"
        >
          OK
        </button>
        <button
          type="button"
          onClick={() => setNodeId(null)}
          className="px-4 py-1 border border-black/25 rounded-sm cursor-pointer hover:bg-black/10"
        >
          {isFa ? 'انصراف' : 'Cancel'}
        </button>
      </div>

      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light={isModernDark} />}
    </div>
  );
};
