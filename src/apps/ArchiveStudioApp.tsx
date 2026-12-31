/**
 * Phase 5D-3: Classic `Archive Studio 3.30` (Real Standard PKZIP `.ZIP` Manager)
 * - Wired 100% live to `src/system/zipEngine.ts` and `src/system/vfsStore.ts`.
 * - Features: browse real entries with packed/unpacked size, ratio & CRC-32 hex;
 *   Add from VFS, Add from PC, Extract To VFS (`C:\Downloads\<name>` or chosen dir),
 *   Test Archive (real IEEE CRC-32 integrity report), View text inside zip, Delete & repack,
 *   Download binary `.ZIP` (opens in real Windows/macOS/Linux!), Info summary,
 *   drag-and-drop real PC files or `.zip` archives, and witty once-per-session Museum Trial reminder.
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { emitOsNotification } from '../system/EraNotificationToast';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';
import { completeQuest } from '../system/questsStore';
import {
  VFS_DOWNLOADS_ID,
  createFile as vfsCreateFile,
  createFolder as vfsCreateFolder,
  formatBytes,
  getNode as vfsGetNode,
  readFile as vfsReadFile,
  useVfs,
  writeFile as vfsWriteFile,
} from '../system/vfsStore';
import {
  MAX_PERSISTED_ZIP_BYTES,
  RUNTIME_ZIP_PREFIX,
  type ZipArchiveEntry,
  type ZipIntegrityItem,
  bytesToZipDataUrl,
  createZipBytes,
  decodeUtf8Bytes,
  encodeUtf8Bytes,
  extractZipEntry,
  parseZipArchive,
  registerRuntimeZip,
  resolveZipNodeBytes,
  verifyZipIntegrity,
} from '../system/zipEngine';
import { VfsFileDialog } from './explorer/VfsFileDialog';

export const ARCHIVE_STUDIO_OPEN_EVENT = 'wes:open-archive-studio';

export interface ArchiveStudioOpenPayload {
  nodeId?: string;
  fileName?: string;
  bytes?: Uint8Array;
}

export function openArchiveStudio(payload?: ArchiveStudioOpenPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<ArchiveStudioOpenPayload>(ARCHIVE_STUDIO_OPEN_EVENT, { detail: payload ?? {} }),
  );
}

const TRIAL_SESSION_KEY = 'win_sim_archive_trial_seen';

const StackedBooksIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="4" width="16" height="5" rx="1" fill="#7C3AED" stroke="#1E1B4B" strokeWidth="1.2" />
    <rect x="4" y="9.5" width="16" height="5" rx="1" fill="#2563EB" stroke="#1E1B4B" strokeWidth="1.2" />
    <rect x="3" y="15" width="16" height="5" rx="1" fill="#16A34A" stroke="#1E1B4B" strokeWidth="1.2" />
    <rect x="10" y="3" width="3" height="18" fill="#F59E0B" stroke="#78350F" strokeWidth="1" />
  </svg>
);

export const ArchiveStudioSurface: React.FC<{
  compact?: boolean;
  initialNodeId?: string;
  initialFileName?: string;
  initialBytes?: Uint8Array | null;
}> = ({ compact = false, initialNodeId, initialFileName, initialBytes }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const { nodes } = useVfs();

  const [archiveName, setArchiveName] = useState(initialFileName ?? 'Museum_Starter_Pack.zip');
  const [archiveNodeId, setArchiveNodeId] = useState<string | null>(initialNodeId ?? null);
  const [archiveBytes, setArchiveBytes] = useState<Uint8Array | null>(initialBytes ?? null);
  const [entries, setEntries] = useState<ZipArchiveEntry[]>([]);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ title: string; text: string } | null>(null);
  const [testReport, setTestReport] = useState<ZipIntegrityItem[] | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [trialOpen, setTrialOpen] = useState(false);
  const [vfsDialog, setVfsDialog] = useState<'open-zip' | 'add-vfs' | null>(null);

  const pcInputRef = useRef<HTMLInputElement | null>(null);

  const loadBytes = useCallback((bytes: Uint8Array, name: string, nodeId: string | null) => {
    try {
      const parsed = parseZipArchive(bytes);
      setArchiveBytes(bytes);
      setArchiveName(name);
      setArchiveNodeId(nodeId);
      setEntries(parsed);
      setSelectedName(parsed[0]?.name ?? null);
      setErrorMsg(null);
      setStatusMsg(`${parsed.length} item(s) · ${formatBytes(bytes.length)}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid ZIP archive.');
      setEntries([]);
    }
  }, []);

  // Load initial archive from prop or auto-open seeded Museum_Starter_Pack.zip
  useEffect(() => {
    if (initialBytes) {
      loadBytes(initialBytes, initialFileName ?? 'Archive.zip', initialNodeId ?? null);
      return;
    }
    if (initialNodeId) {
      const node = vfsGetNode(initialNodeId);
      const b = resolveZipNodeBytes(node);
      if (b) {
        loadBytes(b, node?.name ?? initialFileName ?? 'Archive.zip', initialNodeId);
        return;
      }
    }
    const starter = Object.values(nodes).find(
      (n) => n.kind === 'file' && n.name.toLowerCase() === 'museum_starter_pack.zip',
    );
    if (starter) {
      const b = resolveZipNodeBytes(starter);
      if (b) loadBytes(b, starter.name, starter.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialNodeId, initialFileName, initialBytes]);

  // Show witty Museum 40-day evaluation reminder once per session
  useEffect(() => {
    if (compact) return;
    try {
      if (!sessionStorage.getItem(TRIAL_SESSION_KEY)) {
        sessionStorage.setItem(TRIAL_SESSION_KEY, '1');
        setTrialOpen(true);
      }
    } catch {
      /* ignore */
    }
  }, [compact]);

  const persistBytesToVfs = useCallback(
    (bytes: Uint8Array, name: string, existingNodeId: string | null) => {
      const safeName = name.toLowerCase().endsWith('.zip') ? name : `${name}.zip`;
      const content =
        bytes.length <= MAX_PERSISTED_ZIP_BYTES
          ? bytesToZipDataUrl(bytes)
          : `${RUNTIME_ZIP_PREFIX}${registerRuntimeZip(bytes)}`;
      if (existingNodeId && vfsGetNode(existingNodeId)) {
        vfsWriteFile(existingNodeId, content);
        return existingNodeId;
      }
      const created = vfsCreateFile(VFS_IDS.documents, safeName, content, 'system');
      return created?.id ?? null;
    },
    [],
  );

  const zipFilesInVfs = useMemo(
    () =>
      Object.values(nodes).filter(
        (n) => n.kind === 'file' && n.name.toLowerCase().endsWith('.zip') && n.parentId !== VFS_IDS.recycle,
      ),
    [nodes],
  );

  const totals = useMemo(() => {
    const raw = entries.reduce((s, e) => s + e.uncompressedSize, 0);
    const packed = entries.reduce((s, e) => s + e.compressedSize, 0);
    const ratio = raw > 0 ? Math.max(0, Math.round((1 - packed / raw) * 100)) : 0;
    return { raw, packed, ratio };
  }, [entries]);

  const handleAddEntries = async (newItems: Array<{ path: string; data: Uint8Array }>) => {
    if (newItems.length === 0) return;
    const kept: Array<{ path: string; data: Uint8Array }> = [];
    if (archiveBytes) {
      for (const e of entries) {
        if (e.isDir) continue;
        if (newItems.some((ni) => ni.path.toLowerCase() === e.name.toLowerCase())) continue;
        try {
          const data = await extractZipEntry(archiveBytes, e);
          kept.push({ path: e.name, data });
        } catch {
          /* skip corrupt entry */
        }
      }
    }
    const nextBytes = await createZipBytes([...kept, ...newItems]);
    const savedId = persistBytesToVfs(nextBytes, archiveName, archiveNodeId);
    loadBytes(nextBytes, archiveName, savedId);
    completeQuest('q-zip-master');
    setStatusMsg(isFa ? `${newItems.length} فایل به آرشیو افزوده شد.` : `Added ${newItems.length} file(s).`);
  };

  const handlePcFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    if (list.length === 1 && list[0].name.toLowerCase().endsWith('.zip')) {
      const buf = new Uint8Array(await list[0].arrayBuffer());
      const id = persistBytesToVfs(buf, list[0].name, null);
      loadBytes(buf, list[0].name, id);
      completeQuest('q-zip-master');
      return;
    }
    const items: Array<{ path: string; data: Uint8Array }> = [];
    for (const f of list) {
      if (f.size > 2_000_000) continue;
      items.push({ path: f.name, data: new Uint8Array(await f.arrayBuffer()) });
    }
    await handleAddEntries(items);
  };

  const handleExtractAllToDownloads = async () => {
    if (!archiveBytes || entries.length === 0) return;
    const folderName = archiveName.replace(/\.zip$/i, '') || 'Extracted';
    const targetFolder = vfsCreateFolder(VFS_DOWNLOADS_ID, folderName);
    const parentId = targetFolder?.id ?? VFS_DOWNLOADS_ID;
    let count = 0;
    for (const entry of entries) {
      if (entry.isDir) continue;
      const data = await extractZipEntry(archiveBytes, entry);
      const leaf = entry.name.split('/').pop() || entry.name;
      const isImg = /\.(png|jpg|jpeg|gif|webp|bmp|svg)$/i.test(leaf);
      const text = isImg ? '' : decodeUtf8Bytes(data);
      vfsCreateFile(parentId, leaf, isImg ? bytesToZipDataUrl(data).replace('application/zip', 'image/png') : text, isImg ? 'image' : 'text');
      count++;
    }
    completeQuest('q-zip-master');
    emitOsNotification({
      title: isFa ? 'استخراج آرشیو انجام شد' : 'Archive Extracted',
      body: isFa
        ? `${count} فایل در C:\\Downloads\\${folderName} استخراج شد.`
        : `Extracted ${count} file(s) to C:\\Downloads\\${folderName}.`,
      appName: 'Archive Studio 3.30',
      iconKind: 'system',
    });
    setStatusMsg(isFa ? `${count} فایل استخراج شد.` : `Extracted ${count} file(s) to Downloads.`);
  };

  const handleTestArchive = async () => {
    if (!archiveBytes) return;
    const report = await verifyZipIntegrity(archiveBytes);
    setTestReport(report);
    completeQuest('q-zip-master');
  };

  const handleViewSelected = async () => {
    if (!archiveBytes || !selectedName) return;
    const entry = entries.find((e) => e.name === selectedName);
    if (!entry || entry.isDir) return;
    const data = await extractZipEntry(archiveBytes, entry);
    setPreviewDoc({ title: entry.name, text: decodeUtf8Bytes(data).slice(0, 12000) });
  };

  const handleDeleteSelected = async () => {
    if (!archiveBytes || !selectedName) return;
    const kept: Array<{ path: string; data: Uint8Array }> = [];
    for (const e of entries) {
      if (e.isDir || e.name === selectedName) continue;
      const data = await extractZipEntry(archiveBytes, e);
      kept.push({ path: e.name, data });
    }
    const nextBytes = await createZipBytes(kept);
    const savedId = persistBytesToVfs(nextBytes, archiveName, archiveNodeId);
    loadBytes(nextBytes, archiveName, savedId);
  };

  const handleDownloadRealZip = () => {
    if (!archiveBytes) return;
    const copy = new Uint8Array(archiveBytes.byteLength);
    copy.set(archiveBytes);
    const blob = new Blob([copy], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = archiveName.toLowerCase().endsWith('.zip') ? archiveName : `${archiveName}.zip`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    completeQuest('q-zip-master');
  };

  const isDark = (era === '10' || era === '11') && darkMode === 1;
  const toolBtnCls = `px-2.5 py-1.5 rounded border text-[11px] font-semibold cursor-pointer flex items-center gap-1 ${
    compact ? 'min-h-[42px]' : ''
  } ${
    isDark
      ? 'bg-white/8 hover:bg-white/15 border-white/15 text-slate-100'
      : 'bg-white hover:bg-amber-50 border-slate-300 text-slate-900'
  }`;

  return (
    <div
      data-testid="archive-studio-surface"
      className={`flex-1 min-h-0 flex flex-col text-xs select-none relative overflow-hidden ${
        isDark ? 'bg-[#1D222B] text-slate-100' : 'bg-[#F0EFE9] text-black'
      }`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files?.length) void handlePcFiles(e.dataTransfer.files);
      }}
    >
      {/* Classic 2004 Toolbar */}
      <div
        className={`shrink-0 p-2 border-b flex flex-wrap items-center gap-1.5 ${
          isDark ? 'bg-[#161B22] border-white/12' : 'bg-[#ECE9D8] border-[#ACA899]'
        }`}
      >
        <button type="button" className={toolBtnCls} onClick={() => setVfsDialog('add-vfs')}>
          {isFa ? '+ افزودن VFS' : 'Add VFS'}
        </button>
        <button type="button" className={toolBtnCls} onClick={() => pcInputRef.current?.click()}>
          {isFa ? '+ از سیستم' : 'Add PC'}
        </button>
        <input
          ref={pcInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) void handlePcFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <button type="button" className={toolBtnCls} onClick={() => void handleExtractAllToDownloads()}>
          {isFa ? 'استخراج همه' : 'Extract To'}
        </button>
        <button type="button" className={toolBtnCls} onClick={() => void handleTestArchive()}>
          {isFa ? 'تست CRC' : 'Test'}
        </button>
        <button type="button" className={toolBtnCls} onClick={() => void handleViewSelected()}>
          {isFa ? 'مشاهده' : 'View'}
        </button>
        {!compact && (
          <button type="button" className={toolBtnCls} onClick={() => void handleDeleteSelected()}>
            {isFa ? 'حذف' : 'Delete'}
          </button>
        )}
        <button
          type="button"
          className={`${toolBtnCls} !bg-[#2563EB] !text-white !border-[#1D4ED8]`}
          onClick={handleDownloadRealZip}
        >
          {isFa ? 'دانلود .ZIP' : 'Download .ZIP'}
        </button>
        {!compact && (
          <button type="button" className={toolBtnCls} onClick={() => setInfoOpen(true)}>
            Info
          </button>
        )}
      </div>

      {/* Quick Archive Selector */}
      <div
        className={`shrink-0 px-2.5 py-1.5 border-b flex flex-wrap items-center gap-2 text-[11px] ${
          isDark ? 'border-white/10 bg-[#1B2029]' : 'border-slate-300 bg-white'
        }`}
      >
        <StackedBooksIcon size={16} />
        <span className="font-mono font-bold truncate max-w-[200px]" dir="ltr">
          {archiveName}
        </span>
        {zipFilesInVfs.length > 0 && (
          <select
            value={archiveNodeId ?? ''}
            onChange={(e) => {
              const found = vfsGetNode(e.target.value);
              const b = resolveZipNodeBytes(found);
              if (found && b) loadBytes(b, found.name, found.id);
            }}
            className={`ml-auto px-2 py-0.5 border text-[11px] max-w-[160px] ${
              isDark ? 'bg-[#11151B] border-white/15 text-white' : 'bg-white border-slate-300 text-black'
            }`}
          >
            {zipFilesInVfs.map((zf) => (
              <option key={zf.id} value={zf.id}>
                {zf.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {errorMsg && (
        <div className="px-3 py-1.5 bg-rose-600 text-white text-[11px] font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Archive Contents Table */}
      <div className={`flex-1 min-h-0 overflow-auto ${isDark ? 'bg-[#14181F]' : 'bg-white'}`}>
        <table className="w-full text-left border-collapse text-[11.5px]" dir="ltr">
          <thead
            className={`sticky top-0 border-b ${
              isDark ? 'bg-[#1F2530] border-white/12' : 'bg-slate-100 border-slate-300'
            }`}
          >
            <tr>
              <th className="py-1.5 px-2.5 font-semibold">Name</th>
              <th className="py-1.5 px-2 font-semibold">Size</th>
              <th className="py-1.5 px-2 font-semibold">Packed</th>
              {!compact && <th className="py-1.5 px-2 font-semibold">Ratio</th>}
              {!compact && <th className="py-1.5 px-2 font-semibold">CRC-32</th>}
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center opacity-60 italic">
                  {isFa
                    ? 'آرشیو خالی است. فایلی از VFS یا کامپیوتر اضافه یا اینجا رها کنید.'
                    : 'Archive is empty. Add files from VFS or drop real files / .ZIP archives here.'}
                </td>
              </tr>
            ) : (
              entries.map((entry) => {
                const ratio =
                  entry.uncompressedSize > 0
                    ? Math.max(0, Math.round((1 - entry.compressedSize / entry.uncompressedSize) * 100))
                    : 0;
                const sel = selectedName === entry.name;
                return (
                  <tr
                    key={entry.name}
                    onClick={() => setSelectedName(entry.name)}
                    onDoubleClick={() => void handleViewSelected()}
                    className={`border-b cursor-pointer ${
                      isDark ? 'border-white/8' : 'border-slate-100'
                    } ${sel ? 'bg-[#0067C0] text-white' : ''}`}
                  >
                    <td className="py-1.5 px-2.5 font-mono truncate max-w-[180px]">{entry.name}</td>
                    <td className="py-1.5 px-2 font-mono">{formatBytes(entry.uncompressedSize)}</td>
                    <td className="py-1.5 px-2 font-mono">{formatBytes(entry.compressedSize)}</td>
                    {!compact && <td className="py-1.5 px-2 font-mono">{ratio}%</td>}
                    {!compact && <td className="py-1.5 px-2 font-mono">{entry.crc32Hex}</td>}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Status Footer */}
      <div
        className={`shrink-0 px-3 py-1 border-t flex items-center justify-between text-[10.5px] font-mono ${
          isDark ? 'border-white/12 bg-[#161B22] text-slate-300' : 'border-[#ACA899] bg-[#ECE9D8] text-slate-800'
        }`}
      >
        <span>
          {entries.length} file(s) · {formatBytes(totals.raw)} / {formatBytes(totals.packed)} ({totals.ratio}% saved)
        </span>
        <span className="font-sans font-semibold text-emerald-600 dark:text-emerald-400 truncate max-w-[45%]">
          {statusMsg}
        </span>
      </div>

      {/* Preview Modal */}
      {previewDoc && (
        <div
          className="absolute inset-0 bg-black/50 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setPreviewDoc(null)}
        >
          <div
            className="w-[460px] max-w-full max-h-[82%] flex flex-col bg-white text-black border border-slate-400 rounded-lg shadow-2xl p-3 gap-2"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center font-bold text-xs">
              <span className="font-mono truncate">{previewDoc.title}</span>
              <button type="button" onClick={() => setPreviewDoc(null)} className="px-2 py-0.5 bg-slate-200 rounded cursor-pointer">
                Close
              </button>
            </div>
            <pre className="flex-1 overflow-auto bg-slate-900 text-slate-100 p-2.5 rounded text-[11px] font-mono whitespace-pre-wrap" dir="ltr">
              {previewDoc.text}
            </pre>
          </div>
        </div>
      )}

      {/* CRC-32 Integrity Report */}
      {testReport && (
        <div
          className="absolute inset-0 bg-black/50 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setTestReport(null)}
        >
          <div
            className="w-[420px] max-w-full max-h-[80%] flex flex-col bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl p-3.5 gap-2"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold text-xs">
              {isFa ? 'گزارش سلامت CRC-32 آرشیو' : 'CRC-32 Integrity Test Report'}
            </div>
            <div className="flex-1 overflow-auto bg-white border border-slate-400 p-2 font-mono text-[10.5px] space-y-1" dir="ltr">
              {testReport.map((item) => (
                <div key={item.name} className={item.ok ? 'text-emerald-700' : 'text-rose-700'}>
                  [{item.ok ? 'OK' : 'FAIL'}] {item.name} — {item.actualCrc}
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setTestReport(null)} className="px-4 py-1 bg-[#0067C0] text-white font-semibold cursor-pointer">
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Modal */}
      {infoOpen && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setInfoOpen(false)}
        >
          <div
            className="w-72 bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl p-3.5 space-y-2 text-xs"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold">Archive Info — {archiveName}</div>
            <div className="bg-white border border-slate-400 p-2 font-mono text-[11px] space-y-1">
              <div>Format: Standard PKZIP (.zip)</div>
              <div>Entries: {entries.length}</div>
              <div>Unpacked: {formatBytes(totals.raw)}</div>
              <div>Packed: {formatBytes(totals.packed)}</div>
              <div>Ratio Saved: {totals.ratio}%</div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setInfoOpen(false)} className="px-4 py-1 bg-[#0067C0] text-white font-semibold cursor-pointer">
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Witty Original Museum 40-Day Reminder */}
      {trialOpen && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setTrialOpen(false)}
        >
          <div
            className="w-80 bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl p-4 space-y-3 text-xs"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 font-bold">
              <StackedBooksIcon size={22} />
              <span>Archive Studio 3.30 — Museum Trial</span>
            </div>
            <p className="leading-relaxed text-[11.5px]">
              {isFa
                ? 'روز ۴۱ از دوره آزمایشی ۴۰ روزه شما سپری شده است! نگران نباشید، در موزه ویندوز می‌توانید تا ابد از این آرشیوساز رایگان استفاده کنید.'
                : 'Day 41 of your 40-day museum evaluation. Feel free to keep zipping real files forever inside Windows Museum · Collector\'s Edition!'}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setTrialOpen(false)}
                className="px-4 py-1 bg-[#0067C0] text-white font-semibold rounded-sm cursor-pointer"
              >
                {isFa ? 'بستن' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {vfsDialog === 'add-vfs' && (
        <VfsFileDialog
          open
          mode="open"
          era={era}
          darkMode={isDark}
          isFa={isFa}
          initialDirId={VFS_IDS.documents}
          filter="all"
          onCancel={() => setVfsDialog(null)}
          onConfirm={({ nodeId, fileName }) => {
            if (nodeId) {
              const raw = vfsReadFile(nodeId) ?? '';
              void handleAddEntries([{ path: fileName, data: encodeUtf8Bytes(raw) }]);
            }
            setVfsDialog(null);
          }}
        />
      )}
    </div>
  );
};

export const ArchiveStudioApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const [open, setOpen] = useState(false);
  const [payload, setPayload] = useState<ArchiveStudioOpenPayload>({});
  const win = useWindowDragResize({
    open,
    defaultWidth: 760,
    defaultHeight: 540,
    minWidth: 380,
    minHeight: 300,
  });

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<ArchiveStudioOpenPayload>).detail ?? {};
      setPayload(detail);
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(ARCHIVE_STUDIO_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(ARCHIVE_STUDIO_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXp = era === 'xp';
  const isDark = (era === '10' || era === '11') && darkMode === 1;
  const isWin11 = era === '11';

  return (
    <div
      data-testid="archive-studio-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className={`flex flex-col overflow-hidden shadow-2xl border ${
        isClassic
          ? 'bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
          : isXp
            ? 'bg-[#ECE9D8] border-2 border-[#0054E3] rounded-t-md'
            : isDark
              ? `bg-[#1F242D] border-white/15 ${isWin11 ? 'rounded-xl' : ''}`
              : `bg-white border-slate-300 ${isWin11 ? 'rounded-xl' : ''}`
      }`}
    >
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between shrink-0 select-none text-xs font-semibold cursor-move"
        style={{
          background: isClassic
            ? '#000080'
            : isXp
              ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
              : isDark
                ? '#181C23'
                : '#E8EEF5',
          color: isClassic || isXp || isDark ? '#FFFFFF' : '#0F172A',
        }}
      >
        <span className="flex items-center gap-2">
          <StackedBooksIcon size={16} />
          <span>{isFa ? 'آرشیوساز کلاسیک (Archive Studio 3.30)' : 'Archive Studio 3.30'}</span>
        </span>
        <div className="flex items-center gap-1" data-no-drag="true">
          <button
            type="button"
            onClick={win.toggleMaximize}
            aria-label="Maximize Archive Studio"
            className="w-6 h-6 flex items-center justify-center hover:bg-white/20 rounded cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4">
              <rect x="1.5" y="1.5" width="7" height="7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Archive Studio"
            className="w-6 h-6 flex items-center justify-center hover:bg-red-600 hover:text-white rounded cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
      </div>
      <ArchiveStudioSurface
        initialNodeId={payload.nodeId}
        initialFileName={payload.fileName}
        initialBytes={payload.bytes}
      />
      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light={isDark} />}
    </div>
  );
};
