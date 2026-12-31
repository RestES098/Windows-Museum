/**
 * Phase 5B-3: Shell Action Modals (`Open With...`, `Print Preview`, Safe `Format Drive`)
 * Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSystem } from '../../kernel/system';
import type { AppId } from '../../kernel/types';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { emitOsNotification } from '../../system/EraNotificationToast';
import { SHELL_ACTION_MODAL_EVENT } from '../../system/shellVerbRegistry';
import {
  VFS_ROOT_E_ID,
  exportNodeToRealPc,
  getFileExtension,
  isImageNode,
  openImageViewer,
  permanentlyDelete,
  setDefaultAppForExt,
  useVfs,
} from '../../system/vfsStore';

interface ModalPayload {
  kind: 'open-with' | 'print-preview' | 'format-drive';
  nodeId?: string;
  driveLetter?: 'A' | 'E';
}

export const ShellActionModals: React.FC = () => {
  const era = useSystem((s) => s.era);
  const isFa = useRealismStore((s) => s.lang) === 'fa';
  const { nodes } = useVfs();

  const [payload, setPayload] = useState<ModalPayload | null>(null);
  const [selectedApp, setSelectedApp] = useState<AppId>('notepad');
  const [alwaysUse, setAlwaysUse] = useState(false);
  const [formatConfirmed, setFormatConfirmed] = useState(false);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<ModalPayload>).detail;
      if (detail) {
        setPayload(detail);
        setFormatConfirmed(false);
        setAlwaysUse(false);
        setSelectedApp('notepad');
      }
    };
    window.addEventListener(SHELL_ACTION_MODAL_EVENT, onOpen);
    return () => window.removeEventListener(SHELL_ACTION_MODAL_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPayload(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload]);

  if (!payload) return null;

  const node = payload.nodeId ? nodes[payload.nodeId] : undefined;

  const handleOpenWith = () => {
    if (!node) return;
    if (alwaysUse) {
      const ext = getFileExtension(node.name);
      if (ext) setDefaultAppForExt(ext, selectedApp);
    }
    const wm = useWindowManager.getState();
    if (selectedApp === 'paint' && isImageNode(node)) {
      openImageViewer(node.id);
    } else if (selectedApp === 'terminal') {
      wm.open('terminal', { initialProfile: era === '11' ? 'powershell' : 'cmd' });
    } else if (selectedApp === 'browser') {
      wm.open('browser');
    } else if (selectedApp === 'explorer') {
      wm.open('explorer', { folderId: node.parentId ?? 'desktop' });
    } else {
      wm.open('notepad', { fileId: node.id });
    }
    setPayload(null);
  };

  const handleFormatUsb = () => {
    if (payload.driveLetter !== 'E' || !formatConfirmed) return;
    const targets = Object.values(nodes).filter((n) => n.parentId === VFS_ROOT_E_ID && !n.systemFolder);
    for (const t of targets) permanentlyDelete(t.id);
    setPayload(null);
    emitOsNotification({
      title: isFa ? 'فرمت انجام شد' : 'Format Complete',
      body: isFa ? 'درایو E:\\ (Museum USB) با موفقیت پاک‌سازی شد.' : 'Museum USB (E:) formatted cleanly. Drive C: untouched.',
      appName: 'File Explorer',
      iconKind: 'system',
    });
  };

  return (
    <div
      data-testid="shell-action-modal"
      className="fixed inset-0 bg-black/45 flex items-center justify-center p-3"
      style={{ zIndex: Z_LAYERS.flyout + 40 }}
      onPointerDown={() => setPayload(null)}
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        onPointerDown={(e) => e.stopPropagation()}
        className="w-[420px] max-w-[96vw] rounded-xl bg-white text-slate-900 border border-slate-300 shadow-2xl overflow-hidden text-xs select-none"
      >
        <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between font-bold">
          <span>
            {payload.kind === 'open-with'
              ? isFa
                ? 'باز کردن با برنامه دیگر...'
                : 'Open With...'
              : payload.kind === 'print-preview'
                ? isFa
                  ? 'پیش‌نمایش چاپ'
                  : 'Print Preview'
                : isFa
                  ? `فرمت درایو ${payload.driveLetter ?? 'E'}:`
                  : `Format Drive (${payload.driveLetter ?? 'E'}:)`}
          </span>
          <button
            type="button"
            onClick={() => setPayload(null)}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-red-600 hover:text-white cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-3">
          {payload.kind === 'open-with' && (
            <>
              <div className="text-[11px] text-slate-600">
                {isFa ? 'یک برنامه برای باز کردن انتخاب کنید:' : `Select an app to open "${node?.name ?? 'file'}":`}
              </div>
              <div className="space-y-1">
                {(
                  [
                    ['notepad', 'Notepad'],
                    ['paint', 'Photo Viewer / Paint'],
                    ['terminal', 'Terminal / Command Prompt'],
                    ['browser', 'Browser'],
                    ['explorer', 'File Explorer'],
                  ] as Array<[AppId, string]>
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedApp(id)}
                    className={`w-full px-3 py-2 rounded border text-start cursor-pointer font-medium ${
                      selectedApp === id
                        ? 'bg-[#0067C0] text-white border-[#0067C0]'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-[11px] cursor-pointer pt-1">
                <input type="checkbox" checked={alwaysUse} onChange={(e) => setAlwaysUse(e.target.checked)} />
                <span>{isFa ? 'همیشه از این برنامه استفاده شود' : 'Always use this app for this file type'}</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={handleOpenWith} className="px-4 py-1.5 rounded bg-[#0067C0] text-white font-semibold cursor-pointer">
                  OK
                </button>
                <button type="button" onClick={() => setPayload(null)} className="px-4 py-1.5 rounded border border-slate-300 cursor-pointer">
                  {isFa ? 'انصراف' : 'Cancel'}
                </button>
              </div>
            </>
          )}

          {payload.kind === 'print-preview' && node && (
            <>
              <div className="p-3 bg-white border border-slate-300 shadow-inner max-h-60 overflow-auto rounded">
                <div className="text-[10px] text-slate-400 border-b border-slate-200 pb-1 mb-2 font-mono">
                  {node.name} — Windows Museum Print Spooler
                </div>
                {isImageNode(node) ? (
                  <img src={node.content ?? ''} alt={node.name} className="max-h-44 mx-auto object-contain" />
                ) : (
                  <pre className="whitespace-pre-wrap font-mono text-[10.5px] leading-snug text-slate-800">
                    {node.content ?? ''}
                  </pre>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                    setPayload(null);
                  }}
                  className="px-4 py-1.5 rounded bg-[#0067C0] text-white font-semibold cursor-pointer"
                >
                  {isFa ? 'چاپ' : 'Print'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportNodeToRealPc(node.id);
                    setPayload(null);
                  }}
                  className="px-3 py-1.5 rounded border border-slate-300 cursor-pointer"
                >
                  {isFa ? 'ذخیره خروجی' : 'Save Output'}
                </button>
              </div>
            </>
          )}

          {payload.kind === 'format-drive' && (
            <>
              <div className="p-3 rounded bg-amber-50 border border-amber-300 text-amber-900 text-[11px] leading-relaxed">
                {payload.driveLetter === 'E'
                  ? isFa
                    ? 'هشدار: فرمت کردن درایو E:\\ تمام فایل‌های داخل فلش USB را حذف می‌کند. درایو سیستم C:\\ دست‌نخورده باقی می‌ماند.'
                    : 'Warning: Formatting Museum USB (E:) erases all user files on E:. Drive C: system files are strictly protected.'
                  : isFa
                    ? 'این درایو فقط‌خواندنی یا محافظت‌شده است.'
                    : 'This drive is protected and cannot be formatted.'}
              </div>
              {payload.driveLetter === 'E' && (
                <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                  <input type="checkbox" checked={formatConfirmed} onChange={(e) => setFormatConfirmed(e.target.checked)} />
                  <span>{isFa ? 'تأیید می‌کنم که فایل‌های E:\\ پاک شوند' : 'I confirm erasing all user files on E:\\'}</span>
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                {payload.driveLetter === 'E' && (
                  <button
                    type="button"
                    disabled={!formatConfirmed}
                    onClick={handleFormatUsb}
                    className="px-4 py-1.5 rounded bg-rose-600 text-white font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {isFa ? 'شروع فرمت' : 'Start Format'}
                  </button>
                )}
                <button type="button" onClick={() => setPayload(null)} className="px-4 py-1.5 rounded border border-slate-300 cursor-pointer">
                  {isFa ? 'بستن' : 'Close'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
