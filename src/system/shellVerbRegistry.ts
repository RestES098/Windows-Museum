/**
 * Phase 5B-3: Typed Single Source of Truth for:
 * - Extension- & Era-Aware Context Menu Verbs (`ShellVerb[]`)
 * - Exact Single-Instance / Tabbed-Single / Multi-Instance Window Policy
 * - Persistent `pinnedTaskbarApps`, `pinnedStartApps`, `taskbarLocked`, and live `recentAppItems`
 *   (powers Windows 7–11 Taskbar Jump Lists & Start Menu Pinning!)
 * Zero Unicode emojis — iconKind tags map strictly to inline SVGs in `ShellContextMenu.tsx`.
 */
import { useEffect, useState } from 'react';
import type { AppId, EraId, VFSNode } from '../kernel/types';
import { getFileExtension } from './vfsStore';

export type ShellVerbIconKind =
  | 'open'
  | 'edit'
  | 'run'
  | 'shield'
  | 'print'
  | 'cut'
  | 'copy'
  | 'rename'
  | 'delete'
  | 'share'
  | 'pin'
  | 'terminal'
  | 'wallpaper'
  | 'rotate'
  | 'eject'
  | 'props'
  | 'send'
  | 'restore'
  | 'compat'
  | 'defrag'
  | 'format'
  | 'cleanup';

export interface ShellVerb {
  id: string;
  labelEn: string;
  labelFa: string;
  bold?: boolean;
  disabled?: boolean;
  uacShield?: boolean;
  separatorBefore?: boolean;
  iconKind?: ShellVerbIconKind;
  submenu?: ShellVerb[];
  primaryStrip?: 'cut' | 'copy' | 'rename' | 'share' | 'delete';
}

export type WindowInstancePolicy = 'single' | 'tabbed-single' | 'multi';

export function getWindowInstancePolicy(appId: AppId, era: EraId): WindowInstancePolicy {
  if (appId === 'notepad' || appId === 'terminal') {
    return era === '11' ? 'tabbed-single' : 'multi';
  }
  if (appId === 'browser') {
    return 'tabbed-single';
  }
  if (appId === 'calculator' || appId === 'paint') {
    return 'multi';
  }
  return 'single';
}

export interface ShellTargetDescriptor {
  kind: 'file' | 'folder' | 'drive' | 'recycle-item';
  node?: VFSNode;
  driveLetter?: 'A' | 'C' | 'D' | 'E';
  ext?: string;
  isPinnedTaskbar?: boolean;
  isPinnedStart?: boolean;
  isSystem?: boolean;
}

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg']);
const TEXT_EXTS = new Set(['txt', 'md', 'log']);
const SCRIPT_EXTS = new Set(['bat', 'cmd']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'mid', 'ogg']);
const VIDEO_EXTS = new Set(['mp4', 'webm']);
const CODE_EXTS = new Set(['json', 'ini', 'cfg', 'csv', 'html', 'htm', 'xml', 'js', 'ts', 'css']);

export function getShellVerbsForTarget(
  target: ShellTargetDescriptor,
  era: EraId,
  isWin11Expanded: boolean,
): ShellVerb[] {
  const is16Bit = era === '1.0' || era === '3.1';
  const isVistaPlus = era === 'vista' || era === '7' || era === '8' || era === '10' || era === '11';
  const isWin7Plus = era === '7' || era === '8' || era === '10' || era === '11';
  const isWin10Plus = era === '10' || era === '11';
  const isWin11 = era === '11';
  const name = target.node?.name ?? '';
  const ext = (target.ext ?? getFileExtension(name)).toLowerCase();
  const isLocked = Boolean(target.node?.systemFolder || target.isSystem);

  if (target.kind === 'recycle-item') {
    return [
      { id: 'restore', labelEn: 'Restore', labelFa: 'بازیابی', bold: true, iconKind: 'restore' },
      { id: 'perm-delete', labelEn: 'Delete permanently', labelFa: 'حذف دائمی', separatorBefore: true, iconKind: 'delete' },
      { id: 'properties', labelEn: 'Properties', labelFa: 'مشخصات', separatorBefore: true, iconKind: 'props' },
    ];
  }

  const sendToMenu: ShellVerb = {
    id: 'sendto',
    labelEn: 'Send to',
    labelFa: 'ارسال به',
    iconKind: 'send',
    submenu: [
      { id: 'send-desktop', labelEn: 'Desktop (create copy)', labelFa: 'دسکتاپ (کپی)' },
      { id: 'send-documents', labelEn: 'Documents', labelFa: 'اسناد (Documents)' },
      ...(era !== '1.0' && era !== '3.1'
        ? [{ id: 'send-usb', labelEn: 'Museum USB (E:)', labelFa: 'فلش USB (E:)' }]
        : []),
      { id: 'send-mail', labelEn: 'Mail recipient (Hotmail 2002)', labelFa: 'ارسال با ایمیل (Hotmail)' },
    ],
  };

  if (target.kind === 'drive') {
    const letter: 'A' | 'C' | 'D' | 'E' =
      target.driveLetter ?? (target.node?.id === 'root-d' ? 'D' : target.node?.id === 'root-e' ? 'E' : 'C');
    const verbs: ShellVerb[] = [
      { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
    ];
    if (isWin11 && letter !== 'A') {
      verbs.push({ id: 'open-new-tab', labelEn: 'Open in new tab', labelFa: 'باز کردن در تب جدید', iconKind: 'open' });
    }
    if (letter === 'D' || letter === 'E') {
      verbs.push({ id: 'eject', labelEn: 'Eject', labelFa: 'خارج کردن ایمن (Eject)', separatorBefore: true, iconKind: 'eject' });
    }
    if (letter !== 'A') {
      verbs.push(
        { id: 'defrag', labelEn: 'Optimize / Defragment', labelFa: 'یکپارچه‌سازی (Defrag)', separatorBefore: true, iconKind: 'defrag' },
        { id: 'cleanup', labelEn: 'Disk Cleanup', labelFa: 'پاک‌سازی دیسک', iconKind: 'cleanup' },
      );
    }
    if (letter === 'E' || letter === 'A') {
      verbs.push({ id: 'format', labelEn: 'Format...', labelFa: 'فرمت درایو...', iconKind: 'format' });
    }
    verbs.push({ id: 'properties', labelEn: 'Properties', labelFa: 'مشخصات درایو', separatorBefore: true, iconKind: 'props' });
    return verbs;
  }

  if (target.kind === 'folder') {
    const termLabel =
      era === '11'
        ? { en: 'Open in Windows Terminal', fa: 'باز کردن در Windows Terminal' }
        : era === '10'
          ? { en: 'Open PowerShell window here', fa: 'باز کردن PowerShell اینجا' }
          : { en: 'Open command window here', fa: 'باز کردن CMD اینجا' };
    const verbs: ShellVerb[] = [
      { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
    ];
    if (isWin11) {
      verbs.push({ id: 'open-new-tab', labelEn: 'Open in new tab', labelFa: 'باز کردن در تب جدید', iconKind: 'open' });
    }
    if (!is16Bit) {
      verbs.push({ id: 'open-terminal', labelEn: termLabel.en, labelFa: termLabel.fa, iconKind: 'terminal' });
    }
    if (isWin10Plus) {
      verbs.push({ id: 'pin-start', labelEn: 'Pin to Quick access', labelFa: 'سنجاق به دسترسی سریع', iconKind: 'pin' });
    }
    if (!is16Bit) verbs.push({ id: 'compress-zip', labelEn: 'Compress to ZIP archive', labelFa: 'فشرده‌سازی به فایل ZIP', iconKind: 'copy' });
    if (!is16Bit) verbs.push({ ...sendToMenu, separatorBefore: true });
    verbs.push(
      { id: 'cut', labelEn: 'Cut', labelFa: 'برش (Cut)', separatorBefore: true, disabled: isLocked, iconKind: 'cut', primaryStrip: 'cut' },
      { id: 'copy', labelEn: 'Copy', labelFa: 'کپی (Copy)', disabled: isLocked, iconKind: 'copy', primaryStrip: 'copy' },
      { id: 'delete', labelEn: 'Delete', labelFa: 'حذف (Delete)', separatorBefore: true, disabled: isLocked, iconKind: 'delete', primaryStrip: 'delete' },
      { id: 'rename', labelEn: 'Rename', labelFa: 'تغییر نام (F2)', disabled: isLocked, iconKind: 'rename', primaryStrip: 'rename' },
      { id: 'properties', labelEn: 'Properties', labelFa: 'مشخصات', separatorBefore: true, iconKind: 'props' },
    );
    return isWin11 && !isWin11Expanded ? condenseWin11Verbs(verbs) : verbs;
  }

  // FILE VERBS (Extension-Aware!)
  const verbs: ShellVerb[] = [];

  if (is16Bit) {
    verbs.push(
      { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
      { id: 'print', labelEn: 'Print', labelFa: 'چاپ', iconKind: 'print' },
      { id: 'copy', labelEn: 'Copy', labelFa: 'کپی', separatorBefore: true, iconKind: 'copy' },
      { id: 'delete', labelEn: 'Delete', labelFa: 'حذف', disabled: isLocked, iconKind: 'delete' },
      { id: 'rename', labelEn: 'Rename', labelFa: 'تغییر نام', disabled: isLocked, iconKind: 'rename' },
    );
    return verbs;
  }

  if (SCRIPT_EXTS.has(ext)) {
    verbs.push(
      { id: 'run', labelEn: 'Run', labelFa: 'اجرا (Run)', bold: true, iconKind: 'run' },
      ...(isVistaPlus
        ? [{ id: 'run-admin', labelEn: 'Run as administrator', labelFa: 'اجرا با دسترسی مدیر (Admin)', uacShield: true, iconKind: 'shield' as const }]
        : []),
      { id: 'edit', labelEn: 'Edit', labelFa: 'ویرایش در Notepad', iconKind: 'edit' },
      { id: 'open-location', labelEn: 'Open file location', labelFa: 'باز کردن مسیر فایل', iconKind: 'open' },
    );
  } else if (IMAGE_EXTS.has(ext)) {
    verbs.push(
      { id: 'open', labelEn: 'Preview', labelFa: 'پیش‌نمایش تصویر', bold: true, iconKind: 'open' },
      { id: 'edit-paint', labelEn: 'Edit with Paint', labelFa: 'ویرایش در نقاشی (Paint)', iconKind: 'edit' },
      { id: 'set-wallpaper', labelEn: 'Set as desktop background', labelFa: 'تنظیم به عنوان پس‌زمینه', iconKind: 'wallpaper' },
      { id: 'rotate-right', labelEn: 'Rotate right', labelFa: 'چرخش به راست (۹۰°)', iconKind: 'rotate' },
      { id: 'rotate-left', labelEn: 'Rotate left', labelFa: 'چرخش به چپ (-۹۰°)', iconKind: 'rotate' },
      { id: 'print', labelEn: 'Print', labelFa: 'چاپ تصویر', iconKind: 'print' },
      {
        id: 'openwith',
        labelEn: 'Open with',
        labelFa: 'باز کردن با',
        submenu: [
          { id: 'openwith-viewer', labelEn: 'Photo Viewer', labelFa: 'نمایشگر تصویر' },
          { id: 'openwith-browser', labelEn: 'Browser', labelFa: 'مرورگر' },
          { id: 'openwith-dialog', labelEn: 'Choose another app...', labelFa: 'انتخاب برنامه دیگر...' },
        ],
      },
    );
  } else if (ext === 'exe') {
    verbs.push(
      { id: 'open', labelEn: 'Open', labelFa: 'اجرا', bold: true, iconKind: 'open' },
      ...(isVistaPlus
        ? [{ id: 'run-admin', labelEn: 'Run as administrator', labelFa: 'اجرا با دسترسی مدیر (Admin)', uacShield: true, iconKind: 'shield' as const }]
        : []),
      ...(isWin7Plus
        ? [{ id: 'compat', labelEn: 'Troubleshoot compatibility', labelFa: 'رفع مشکل سازگاری', iconKind: 'compat' as const }]
        : []),
      {
        id: 'pin-start',
        labelEn: target.isPinnedStart ? 'Unpin from Start' : 'Pin to Start',
        labelFa: target.isPinnedStart ? 'برداشتن از Start' : 'سنجاق به منوی Start',
        iconKind: 'pin',
      },
      {
        id: 'pin-taskbar',
        labelEn: target.isPinnedTaskbar ? 'Unpin from taskbar' : 'Pin to taskbar',
        labelFa: target.isPinnedTaskbar ? 'برداشتن از نوار وظیفه' : 'سنجاق به نوار وظیفه',
        iconKind: 'pin',
      },
      { id: 'open-location', labelEn: 'Open file location', labelFa: 'باز کردن مسیر فایل', iconKind: 'open' },
    );
  } else if (ext === 'reg') {
    verbs.push(
      { id: 'merge-reg', labelEn: 'Merge', labelFa: 'ادغام در رجیستری (Merge)', bold: true, uacShield: isVistaPlus, iconKind: 'shield' },
      { id: 'edit', labelEn: 'Edit', labelFa: 'ویرایش در Notepad', iconKind: 'edit' },
      { id: 'inspect-regedit', labelEn: 'Open Registry Editor', labelFa: 'باز کردن در RegEdit', iconKind: 'open' },
      { id: 'print', labelEn: 'Print', labelFa: 'چاپ', iconKind: 'print' },
    );
  } else if (ext === 'rtf' || ext === 'wri') {
    verbs.push(
      { id: 'open-wordpad', labelEn: 'Open in WordPad', labelFa: 'باز کردن در WordPad', bold: true, iconKind: 'open' },
      { id: 'edit', labelEn: 'Edit as Text (Notepad)', labelFa: 'ویرایش متنی (Notepad)', iconKind: 'edit' },
      { id: 'print', labelEn: 'Print', labelFa: 'چاپ', iconKind: 'print' },
    );
  } else if (ext === 'crd') {
    verbs.push(
      { id: 'open-cardfile', labelEn: 'Open in Cardfile', labelFa: 'باز کردن در Cardfile', bold: true, iconKind: 'open' },
      { id: 'edit', labelEn: 'Edit as JSON', labelFa: 'ویرایش در Notepad', iconKind: 'edit' },
    );
  } else if (ext === 'mswmm') {
    verbs.push(
      { id: 'open-moviemaker', labelEn: 'Open in Movie Maker', labelFa: 'باز کردن در Movie Maker', bold: true, iconKind: 'open' },
      { id: 'edit', labelEn: 'Edit Project File', labelFa: 'ویرایش در Notepad', iconKind: 'edit' },
    );
  } else if (ext === 'zip' || ext === 'rar') {
    verbs.push(
      { id: 'open-archive', labelEn: 'Open in Archive Studio', labelFa: 'باز کردن در Archive Studio', bold: true, iconKind: 'open' },
      { id: 'extract-here', labelEn: 'Extract here', labelFa: 'استخراج در همین پوشه', iconKind: 'copy' },
      { id: 'extract-to', labelEn: 'Extract to Downloads', labelFa: 'استخراج در پوشه Downloads', iconKind: 'send' },
    );
  } else if (ext === 'html' || ext === 'htm') {
    verbs.push(
      { id: 'open-browser', labelEn: 'Open in Browser', labelFa: 'باز کردن در مرورگر', bold: true, iconKind: 'open' },
      { id: 'edit', labelEn: 'Edit with Notepad', labelFa: 'ویرایش در Notepad', iconKind: 'edit' },
      { id: 'print', labelEn: 'Print', labelFa: 'چاپ', iconKind: 'print' },
    );
  } else if (AUDIO_EXTS.has(ext)) {
    verbs.push(
      { id: 'play-winamp', labelEn: 'Play in Winamp', labelFa: 'پخش در Winamp', bold: true, iconKind: 'run' },
      { id: 'play-wmp', labelEn: 'Play in Windows Media Player', labelFa: 'پخش در Media Player', iconKind: 'open' },
      { id: 'enqueue-winamp', labelEn: 'Add to Winamp Playlist', labelFa: 'افزودن به لیست پخش Winamp', iconKind: 'copy' },
    );
  } else if (VIDEO_EXTS.has(ext)) {
    verbs.push(
      { id: 'play-wmp', labelEn: 'Play in Windows Media Player', labelFa: 'پخش ویدیو در Media Player', bold: true, iconKind: 'run' },
    );
  } else if (CODE_EXTS.has(ext)) {
    verbs.push(
      { id: 'open', labelEn: 'Open in Notepad', labelFa: 'باز کردن در Notepad', bold: true, iconKind: 'open' },
      { id: 'inspect-terminal', labelEn: 'Inspect in Terminal (type)', labelFa: 'نمایش در ترمینال (type)', iconKind: 'terminal' },
      { id: 'print', labelEn: 'Print', labelFa: 'چاپ', iconKind: 'print' },
    );
  } else if (TEXT_EXTS.has(ext) || true) {
    verbs.push(
      { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
      { id: 'edit', labelEn: 'Edit', labelFa: 'ویرایش در Notepad', iconKind: 'edit' },
      { id: 'print', labelEn: 'Print', labelFa: 'پیش‌نمایش چاپ', iconKind: 'print' },
      {
        id: 'openwith',
        labelEn: 'Open with',
        labelFa: 'باز کردن با',
        submenu: [
          { id: 'openwith-notepad', labelEn: 'Notepad', labelFa: 'دفترچه یادداشت (Notepad)' },
          { id: 'openwith-terminal', labelEn: 'Terminal (type)', labelFa: 'ترمینال (type)' },
          { id: 'openwith-browser', labelEn: 'Browser Viewer', labelFa: 'مرورگر' },
          { id: 'openwith-dialog', labelEn: 'Choose another app...', labelFa: 'انتخاب برنامه دیگر...' },
        ],
      },
    );
  }

  verbs.push(
    ...(!is16Bit && ext !== 'zip' && ext !== 'rar'
      ? [{ id: 'compress-zip', labelEn: 'Compress to ZIP archive', labelFa: 'فشرده‌سازی به فایل ZIP', iconKind: 'copy' as const }]
      : []),
    { ...sendToMenu, separatorBefore: true },
    { id: 'cut', labelEn: 'Cut', labelFa: 'برش (Cut)', separatorBefore: true, disabled: isLocked, iconKind: 'cut', primaryStrip: 'cut' },
    { id: 'copy', labelEn: 'Copy', labelFa: 'کپی (Copy)', disabled: isLocked, iconKind: 'copy', primaryStrip: 'copy' },
    { id: 'export', labelEn: 'Download to Real PC', labelFa: 'دانلود روی سیستم واقعی', iconKind: 'share', primaryStrip: 'share' },
    { id: 'delete', labelEn: 'Delete', labelFa: 'حذف (Delete)', separatorBefore: true, disabled: isLocked, iconKind: 'delete', primaryStrip: 'delete' },
    { id: 'rename', labelEn: 'Rename', labelFa: 'تغییر نام (F2)', disabled: isLocked, iconKind: 'rename', primaryStrip: 'rename' },
    { id: 'properties', labelEn: 'Properties', labelFa: 'مشخصات', separatorBefore: true, iconKind: 'props' },
  );

  return isWin11 && !isWin11Expanded ? condenseWin11Verbs(verbs) : verbs;
}

function condenseWin11Verbs(all: ShellVerb[]): ShellVerb[] {
  const stripIds = new Set(['cut', 'copy', 'rename', 'export', 'delete']);
  const primary = all.filter((v) => !stripIds.has(v.id) && v.id !== 'sendto');
  const sliced = primary.slice(0, 5);
  if (!sliced.some((v) => v.id === 'properties')) {
    const props = all.find((v) => v.id === 'properties');
    if (props) sliced.push(props);
  }
  sliced.push({
    id: '__show_more__',
    labelEn: 'Show more options',
    labelFa: 'نمایش گزینه‌های بیشتر',
    separatorBefore: true,
    iconKind: 'open',
  });
  return sliced;
}

/* ============================================================================
 * PERSISTENT PINS, TASKBAR LOCK & LIVE JUMP LIST RECENT ITEMS
 * ============================================================================ */

export interface RecentAppItem {
  id: string;
  label: string;
  payload: Record<string, unknown>;
  ts: number;
}

export interface ShellPinsState {
  pinnedTaskbarApps: AppId[];
  pinnedStartApps: AppId[];
  taskbarLocked: boolean;
  recentAppItems: Record<string, RecentAppItem[]>;
}

const SHELL_PINS_KEY = 'win_sim_shell_pins_v1';
const SHELL_PINS_EVENT = 'win-sim-shell-pins-change';

const DEFAULT_PINS: ShellPinsState = {
  pinnedTaskbarApps: ['explorer', 'notepad', 'terminal', 'browser', 'controlpanel'],
  pinnedStartApps: ['explorer', 'notepad', 'terminal', 'controlpanel'],
  taskbarLocked: true,
  recentAppItems: {
    explorer: [
      { id: 'desktop', label: 'Desktop', payload: { folderId: 'desktop' }, ts: Date.now() },
      { id: 'documents', label: 'Documents', payload: { folderId: 'documents' }, ts: Date.now() - 1000 },
      { id: 'pictures', label: 'Pictures', payload: { folderId: 'pictures' }, ts: Date.now() - 2000 },
      { id: 'downloads', label: 'Downloads', payload: { folderId: 'downloads' }, ts: Date.now() - 3000 },
    ],
    notepad: [
      { id: 'seed-readme', label: 'Read Me.txt', payload: { fileId: 'seed-readme' }, ts: Date.now() },
      { id: 'seed-welcome-bat', label: 'Welcome_Script.bat', payload: { fileId: 'seed-welcome-bat' }, ts: Date.now() - 1000 },
    ],
    terminal: [
      { id: 'term-ps', label: 'PowerShell', payload: { initialProfile: 'powershell' }, ts: Date.now() },
      { id: 'term-cmd', label: 'Command Prompt', payload: { initialProfile: 'cmd' }, ts: Date.now() - 1000 },
      { id: 'term-bat', label: 'Welcome_Script.bat', payload: { initialScriptPath: 'C:\\Desktop\\Welcome_Script.bat' }, ts: Date.now() - 2000 },
    ],
    browser: [
      { id: 'br-yt', label: 'YouTube 2009', payload: { url: 'https://www.youtube.com/watch?v=winxp2009' }, ts: Date.now() },
      { id: 'br-g', label: 'Google 2003', payload: { url: 'http://www.google.com' }, ts: Date.now() - 1000 },
    ],
  },
};

let pinsCache: ShellPinsState | null = null;

export function getShellPins(): ShellPinsState {
  if (pinsCache) return pinsCache;
  try {
    const raw = localStorage.getItem(SHELL_PINS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<ShellPinsState>;
      pinsCache = {
        pinnedTaskbarApps: Array.isArray(p.pinnedTaskbarApps)
          ? p.pinnedTaskbarApps
          : DEFAULT_PINS.pinnedTaskbarApps,
        pinnedStartApps: Array.isArray(p.pinnedStartApps)
          ? p.pinnedStartApps
          : DEFAULT_PINS.pinnedStartApps,
        taskbarLocked: typeof p.taskbarLocked === 'boolean' ? p.taskbarLocked : true,
        recentAppItems:
          p.recentAppItems && typeof p.recentAppItems === 'object'
            ? { ...DEFAULT_PINS.recentAppItems, ...p.recentAppItems }
            : DEFAULT_PINS.recentAppItems,
      };
      return pinsCache;
    }
  } catch {
    /* ignore */
  }
  pinsCache = { ...DEFAULT_PINS };
  return pinsCache;
}

function saveShellPins(next: ShellPinsState): void {
  pinsCache = next;
  try {
    localStorage.setItem(SHELL_PINS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SHELL_PINS_EVENT, { detail: next }));
  }
}

export function togglePinTaskbar(appId: AppId): boolean {
  const cur = getShellPins();
  const exists = cur.pinnedTaskbarApps.includes(appId);
  const pinnedTaskbarApps = exists
    ? cur.pinnedTaskbarApps.filter((a) => a !== appId)
    : [...cur.pinnedTaskbarApps, appId];
  saveShellPins({ ...cur, pinnedTaskbarApps });
  return !exists;
}

export function togglePinStart(appId: AppId): boolean {
  const cur = getShellPins();
  const exists = cur.pinnedStartApps.includes(appId);
  const pinnedStartApps = exists
    ? cur.pinnedStartApps.filter((a) => a !== appId)
    : [...cur.pinnedStartApps, appId];
  saveShellPins({ ...cur, pinnedStartApps });
  return !exists;
}

export function setTaskbarLocked(locked: boolean): void {
  const cur = getShellPins();
  saveShellPins({ ...cur, taskbarLocked: locked });
}

export function recordRecentAppItem(
  appId: string,
  item: { id: string; label: string; payload: Record<string, unknown> },
): void {
  const cur = getShellPins();
  const prev = cur.recentAppItems[appId] ?? [];
  const nextList: RecentAppItem[] = [
    { ...item, ts: Date.now() },
    ...prev.filter((x) => x.id !== item.id),
  ].slice(0, 6);
  saveShellPins({
    ...cur,
    recentAppItems: { ...cur.recentAppItems, [appId]: nextList },
  });
}

export function useShellPins(): ShellPinsState {
  const [state, setState] = useState<ShellPinsState>(() => getShellPins());
  useEffect(() => {
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<ShellPinsState>).detail;
      if (next) setState(next);
    };
    window.addEventListener(SHELL_PINS_EVENT, onChange);
    return () => window.removeEventListener(SHELL_PINS_EVENT, onChange);
  }, []);
  return state;
}

export const OPEN_FILE_PROPS_EVENT = 'winsim:open-file-properties';
export const SHELL_ACTION_MODAL_EVENT = 'winsim:shell-action-modal';
export const FLASH_WINDOW_EVENT = 'winsim:flash-window';

export function openFilePropertiesDialog(
  nodeId: string,
  initialTab: 'general' | 'security' | 'compatibility' | 'details' = 'general',
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_FILE_PROPS_EVENT, { detail: { nodeId, initialTab } }));
}

export function openShellActionModal(detail: {
  kind: 'open-with' | 'print-preview' | 'format-drive';
  nodeId?: string;
  driveLetter?: 'A' | 'E';
}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SHELL_ACTION_MODAL_EVENT, { detail }));
}
