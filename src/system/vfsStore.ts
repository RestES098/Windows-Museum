/**
 * Phase 5B-1: Shared Persistent Virtual File System (VFS) Store & Real PC/Mobile File Bridge
 * Backed directly by kernel `useVFS` so Desktop, 9-Era Explorer, Recycle Bin, Notepad,
 * Photo Viewer, Drag-and-Drop, and MobileMuseumCompanion share ONE live source of truth
 * with zero split-brain. Mirrors cleanly to localStorage ('win_sim_vfs_v1') with quota guards.
 */
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { SIM_REG_PATH, useRegistry } from '../kernel/registry';
import type { EraId, VFSFileType, VFSNode } from '../kernel/types';
import {
  VFS_IDS,
  deleteForever,
  emptyRecycle,
  getDisplayName,
  getDriveD as getKernelDriveD,
  getNodeSizeBytes,
  getPath as getKernelPath,
  isValidFilename,
  moveNode,
  recycleNode,
  renameNode as kernelRenameNode,
  resolvePath as kernelResolvePath,
  restoreNode,
  seedVFS,
  useVFS,
} from '../kernel/vfs';
import { emitOsNotification } from './EraNotificationToast';
import { registerRuntimeMedia } from './mediaDspEngine';
import { completeQuest } from './questsStore';
import { adjustStorageUsedGb } from './systemSettingsStore';
import {
  MAX_PERSISTED_ZIP_BYTES,
  RUNTIME_ZIP_PREFIX,
  bytesToZipDataUrl,
  createZipBytes,
  createZipBytesSync,
  encodeUtf8Bytes,
  registerRuntimeZip,
  resolveZipNodeBytes,
} from './zipEngine';

export const VFS_STORAGE_KEY = 'win_sim_vfs_v1';
export const VFS_CHANGE_EVENT = 'win-sim-vfs-change';
export const VFS_IMAGE_VIEWER_EVENT = 'winsim:open-image-viewer';

export const VFS_ROOT_E_ID = 'root-e';
export const VFS_PARTITION_D_ID = 'root-hdd-d';
export const VFS_PARTITION_E_ID = 'root-hdd-e';
export const VFS_OPTICAL_F_ID = 'root-d';
export const VFS_USB_G_ID = VFS_ROOT_E_ID;
export const VFS_DOWNLOADS_ID = 'downloads';
export const VFS_MUSIC_ID = 'music';
export const VFS_VIDEOS_ID = 'videos';
export const VFS_WINDOWS_ID = 'windows';
export const VFS_MY_PROJECTS_ID = 'my-projects';

const RESERVED_DOS_DEVICE_RE = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;

export function isReservedWindowsDeviceName(name: string): boolean {
  const clean = name.trim();
  if (!clean) return false;
  const base = clean.split('.')[0].trim();
  return RESERVED_DOS_DEVICE_RE.test(base);
}

export function checkReservedDeviceNameError(name: string, isFa = false): string | null {
  if (!isReservedWindowsDeviceName(name)) return null;
  const dev = name.trim().split('.')[0].toUpperCase();
  return isFa
    ? `نام "${dev}" یک نام دستگاه رزروشده در MS-DOS و ویندوز است (CON, PRN, AUX, NUL, COM1-9, LPT1-9) و نمی‌تواند به‌عنوان نام فایل یا پوشه استفاده شود.`
    : `The specified device name "${dev}" is invalid. CON, PRN, AUX, NUL, COM1-COM9, and LPT1-LPT9 are reserved Windows device names inherited from MS-DOS.`;
}

export const MAX_IMPORT_FILE_BYTES = 1_200_000; // 1.2 MB per file
export const MAX_TOTAL_VFS_BYTES = 3_500_000; // ~3.5 MB localStorage safety cap

const BLISS_SKETCH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 750">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1E6AD0"/>
      <stop offset="55%" stop-color="#60A8EE"/>
      <stop offset="100%" stop-color="#DCEEFF"/>
    </linearGradient>
    <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8FD83B"/>
      <stop offset="100%" stop-color="#3C911A"/>
    </linearGradient>
    <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#75C229"/>
      <stop offset="100%" stop-color="#276912"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#sky)"/>
  <g fill="#FFFFFF" opacity="0.88">
    <ellipse cx="260" cy="170" rx="135" ry="42"/>
    <ellipse cx="340" cy="150" rx="95" ry="38"/>
    <ellipse cx="860" cy="140" rx="165" ry="45"/>
    <ellipse cx="950" cy="165" rx="110" ry="34"/>
  </g>
  <path d="M0 440 C260 320 560 490 880 370 C1020 320 1120 350 1200 390 L1200 750 L0 750 Z" fill="url(#hill1)"/>
  <path d="M0 520 C340 410 720 620 1200 440 L1200 750 L0 750 Z" fill="url(#hill2)"/>
  <text x="48" y="704" fill="#FFFFFF" fill-opacity="0.72" font-family="Segoe UI, sans-serif" font-size="22" font-weight="600">Bliss Sketch — Windows Museum · Collector's Edition</text>
</svg>`;

const BLOOM_ART_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 750">
  <defs>
    <radialGradient id="bg" cx="50%" cy="46%" r="72%">
      <stop offset="0%" stop-color="#1D4ED8"/>
      <stop offset="52%" stop-color="#0A1940"/>
      <stop offset="100%" stop-color="#020617"/>
    </radialGradient>
    <linearGradient id="p1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#93C5FD"/>
      <stop offset="55%" stop-color="#2563EB"/>
      <stop offset="100%" stop-color="#1E1B4B"/>
    </linearGradient>
    <linearGradient id="p2" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="100%" stop-color="#1D4ED8"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#bg)"/>
  <g transform="translate(600 375)">
    <path d="M-280 90 C-220 -190 15 -240 90 -25 C140 95 -30 230 -280 90 Z" fill="url(#p1)" opacity="0.9"/>
    <path d="M280 80 C220 -200 -15 -235 -90 -20 C-135 100 35 230 280 80 Z" fill="url(#p2)" opacity="0.88"/>
    <path d="M-150 -210 C-30 -290 155 -225 195 -65 C220 45 65 170 -110 130 C-250 95 -245 -145 -150 -210 Z" fill="url(#p1)" opacity="0.78"/>
    <path d="M-220 145 C-110 245 120 240 230 135 C145 15 -140 10 -220 145 Z" fill="url(#p2)" opacity="0.92"/>
    <circle cx="0" cy="-10" r="88" fill="#60A5FA" opacity="0.28"/>
  </g>
  <text x="48" y="704" fill="#BFDBFE" fill-opacity="0.72" font-family="Segoe UI, sans-serif" font-size="22" font-weight="600">Bloom Art — Windows Museum · Collector's Edition</text>
</svg>`;

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg']);
const TEXT_EXTS = new Set(['txt', 'md', 'ini', 'log', 'bat', 'cmd', 'json', 'csv', 'xml', 'js', 'ts', 'css', 'html', 'cfg', 'sys']);

export function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx > 0 ? name.slice(idx + 1).toLowerCase() : '';
}

export function isImageNode(node: VFSNode | undefined): boolean {
  if (!node || node.kind !== 'file') return false;
  if (node.fileType === 'image') return true;
  if (typeof node.content === 'string' && node.content.startsWith('data:image/')) return true;
  return IMAGE_EXTS.has(getFileExtension(node.name));
}

export function isTextNode(node: VFSNode | undefined): boolean {
  if (!node || node.kind !== 'file') return false;
  if (isImageNode(node)) return false;
  if (node.fileType === 'text') return true;
  return TEXT_EXTS.has(getFileExtension(node.name));
}

export function inferFileTypeFromName(name: string): VFSFileType {
  const ext = getFileExtension(name);
  if (IMAGE_EXTS.has(ext)) return 'image';
  if (ext === 'exe' || ext === 'com') return 'exe';
  if (ext === 'dll' || ext === 'drv') return 'system';
  return 'text';
}

export function getTotalUsedBytes(nodes?: Record<string, VFSNode>): number {
  const map = nodes ?? useVFS.getState().nodes;
  let total = 0;
  for (const n of Object.values(map)) {
    if (n.kind === 'file' && typeof n.content === 'string') {
      total += n.content.length;
    }
  }
  return total;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function makeSeedAdditions(now: number): Record<string, VFSNode> {
  return {
    [VFS_DOWNLOADS_ID]: {
      id: VFS_DOWNLOADS_ID,
      name: 'Downloads',
      kind: 'folder',
      parentId: VFS_IDS.rootC,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    [VFS_MUSIC_ID]: {
      id: VFS_MUSIC_ID,
      name: 'Music',
      kind: 'folder',
      parentId: VFS_IDS.rootC,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    [VFS_VIDEOS_ID]: {
      id: VFS_VIDEOS_ID,
      name: 'Videos',
      kind: 'folder',
      parentId: VFS_IDS.rootC,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    [VFS_WINDOWS_ID]: {
      id: VFS_WINDOWS_ID,
      name: 'Windows',
      kind: 'folder',
      parentId: VFS_IDS.rootC,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    [VFS_MY_PROJECTS_ID]: {
      id: VFS_MY_PROJECTS_ID,
      name: 'My_Projects',
      kind: 'folder',
      parentId: VFS_IDS.documents,
      createdAt: now,
      modifiedAt: now,
    },
    [VFS_ROOT_E_ID]: {
      id: VFS_ROOT_E_ID,
      name: 'Museum USB (E:)',
      kind: 'drive',
      parentId: null,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    'seed-welcome-bat': {
      id: 'seed-welcome-bat',
      name: 'Welcome_Script.bat',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.desktop,
      content: [
        '@echo off',
        'title Windows Museum · Collector\'s Edition - Welcome Script',
        'color 0a',
        'echo ===============================================',
        'echo   Welcome, %USERNAME%! (%OS% / %ERA%)',
        'echo   Windows Museum · Collector\'s Edition Shared VFS Active',
        'echo ===============================================',
        'timeout /t 1',
        'ver',
        'echo Greetings from Welcome_Script.bat on %DATE%! > C:\\Desktop\\greeting.txt',
        'echo Created C:\\Desktop\\greeting.txt live on your Desktop!',
        'echo Try: tree, systeminfo, ipconfig, matrix, or color 1f',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-music-winamp-demo': {
      id: 'seed-music-winamp-demo',
      name: 'Winamp_Demo_Intro.wav',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_MUSIC_ID,
      content: '__MUSEUM_TRACK__:llama-intro',
      createdAt: now,
      modifiedAt: now,
    },
    'seed-music-bliss-meadow': {
      id: 'seed-music-bliss-meadow',
      name: 'Bliss_Meadow_Synth.wav',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_MUSIC_ID,
      content: '__MUSEUM_TRACK__:bliss-meadow',
      createdAt: now,
      modifiedAt: now,
    },
    'seed-desktop-letter': {
      id: 'seed-desktop-letter',
      name: 'Letter to Bill.txt',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.desktop,
      content: [
        'August 24, 1995',
        '',
        'Dear Bill,',
        'Just installed Windows 95. That Start button and Taskbar are unforgettable!',
        'Edit this note in Win 98 SE, press Ctrl+S, then jump to Windows 11.',
        'Your exact text travels forward through time!',
        '',
        '— Time Traveler',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-history-notes': {
      id: 'seed-history-notes',
      name: 'Windows_History_Notes.txt',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.documents,
      content: [
        'Windows OS Timeline (1985 - Present)',
        '------------------------------------',
        '1985  Windows 1.01  - Tiled windows & MS-DOS Executive',
        '1992  Windows 3.1   - Program Manager & TrueType fonts',
        '1995  Windows 95    - Start menu, Taskbar & Explorer',
        '1998  Windows 98 SE - USB support & Active Desktop',
        '2001  Windows XP    - Luna theme, Rover & SP2 Security Center',
        '2007  Windows Vista - Aero Glass, Sidebar & Defender',
        '2009  Windows 7     - Crystal Aero, Snap & Action Center',
        '2012  Windows 8/8.1 - Metro Start Screen & Charms Bar',
        '2015  Windows 10    - Fluent Grid Settings & Live Tiles',
        '2021  Windows 11    - Mica, Centered Dock & Multi-Tab Apps',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-todo-2026': {
      id: 'seed-todo-2026',
      name: 'TODO_2026.md',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.documents,
      content: [
        '# Windows Museum · Collector\'s Edition Checklist',
        '',
        '- [x] Explore all 9 Windows eras',
        '- [x] Open My Computer & Drive Properties',
        '- [x] Test Notepad Ctrl+S time-travel continuity',
        '- [ ] Drag a real PNG or TXT file onto the Desktop',
        '- [ ] Set Bliss_Sketch.svg or Bloom_Art.svg as Wallpaper',
        '- [ ] Export your 3D Collector Card PNG',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-system-specs': {
      id: 'seed-system-specs',
      name: 'System_Specs.json',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.documents,
      content: JSON.stringify(
        {
          museum: 'Windows Museum · Collector\'s Edition',
          vfsSchema: 'win_sim_vfs_v1',
          sharedDrives: ['C:', 'D:', 'E:'],
          creator: 'Hossein Eslami',
          handle: 'RestES098',
          persistence: 'localStorage',
          timeTravelContinuity: true,
        },
        null,
        2,
      ),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-pic-bliss': {
      id: 'seed-pic-bliss',
      name: 'Bliss_Sketch.svg',
      kind: 'file',
      fileType: 'image',
      parentId: VFS_IDS.pictures,
      content: svgToDataUrl(BLISS_SKETCH_SVG),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-pic-bloom': {
      id: 'seed-pic-bloom',
      name: 'Bloom_Art.svg',
      kind: 'file',
      fileType: 'image',
      parentId: VFS_IDS.pictures,
      content: svgToDataUrl(BLOOM_ART_SVG),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-win-winini': {
      id: 'seed-win-winini',
      name: 'win.ini',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_WINDOWS_ID,
      content: '[windows]\r\nload=\r\nrun=\r\nBorderWidth=3\r\n[Desktop]\r\nPattern=(None)\r\n',
      createdAt: now,
      modifiedAt: now,
    },
    'seed-win-sysini': {
      id: 'seed-win-sysini',
      name: 'system.ini',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_WINDOWS_ID,
      content: '[boot]\r\nshell=explorer.exe\r\ndisplay.drv=vga.drv\r\n[386Enh]\r\nPaging=on\r\n',
      createdAt: now,
      modifiedAt: now,
    },
    'seed-win-notepad': {
      id: 'seed-win-notepad',
      name: 'notepad.exe',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_WINDOWS_ID,
      content: 'MZ Windows Museum Notepad Launcher Stub',
      props: { appId: 'notepad' },
      createdAt: now,
      modifiedAt: now,
    },
    'seed-win-calc': {
      id: 'seed-win-calc',
      name: 'calc.exe',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_WINDOWS_ID,
      content: 'MZ Windows Museum Calculator Launcher Stub',
      props: { appId: 'calculator' },
      createdAt: now,
      modifiedAt: now,
    },
    'seed-win-mspaint': {
      id: 'seed-win-mspaint',
      name: 'mspaint.exe',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_WINDOWS_ID,
      content: 'MZ Windows Museum Paint Launcher Stub',
      props: { appId: 'paint' },
      createdAt: now,
      modifiedAt: now,
    },
    'seed-win-cmd': {
      id: 'seed-win-cmd',
      name: 'cmd.exe',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_WINDOWS_ID,
      content: 'MZ Windows Museum Terminal Launcher Stub',
      props: { appId: 'terminal' },
      createdAt: now,
      modifiedAt: now,
    },
    'seed-win-explorer': {
      id: 'seed-win-explorer',
      name: 'explorer.exe',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_WINDOWS_ID,
      content: 'MZ Windows Museum Explorer Launcher Stub',
      props: { appId: 'explorer' },
      createdAt: now,
      modifiedAt: now,
    },
    'seed-win-regedit': {
      id: 'seed-win-regedit',
      name: 'regedit.exe',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_WINDOWS_ID,
      content: 'MZ Windows Museum Registry Editor Launcher Stub',
      props: { appId: 'regedit' },
      createdAt: now,
      modifiedAt: now,
    },
    'seed-usb-backup': {
      id: 'seed-usb-backup',
      name: 'Backup_Notes.txt',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_ROOT_E_ID,
      content: [
        'Museum USB Drive (E:\\) — Writable Portable Storage',
        '--------------------------------------------------',
        'Save any file here from Notepad, Explorer, or Mobile VFS Studio.',
        'Available from Windows 98 SE through Windows 11.',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-usb-capsule': {
      id: 'seed-usb-capsule',
      name: 'TimeCapsule.txt',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_ROOT_E_ID,
      content: [
        'TIME CAPSULE LOG',
        'Created inside Windows Museum · Collector\'s Edition',
        '',
        'Leave a message here for your future self in another Windows era!',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-doc-reg-tweaks': {
      id: 'seed-doc-reg-tweaks',
      name: 'Pro_Tweaks_Demo.reg',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.documents,
      content: [
        'Windows Registry Editor Version 5.00',
        '; Windows Museum · Collector\'s Edition — Live Registry Tweaks Demo',
        '; Double-click to preview and merge directly into the running OS!',
        '',
        '[HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced]',
        '"ShowSecondsInSystemClock"=dword:00000001',
        '"Hidden"=dword:00000001',
        '"TaskbarAl"=dword:00000000',
        '',
        '[HKEY_CURRENT_USER\\Control Panel\\Mouse]',
        '"MouseTrails"="4"',
        '',
        '[HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize]',
        '"EnableTransparency"=dword:00000001',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-doc-wordpad-press': {
      id: 'seed-doc-wordpad-press',
      name: 'Windows_Museum_Press_Release.rtf',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.documents,
      content:
        '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Segoe UI;}{\\f1 Vazirmatn;}}\\fs22 Windows Museum · Collector\'s Edition Press Release\\par Double-click to open in WordPad with rich formatting, RTL/LTR Vazirmatn support, and image insertion.\\par{\\*\\wmhtml ' +
        encodeURIComponent(
          '<h2 style="color:#1D4ED8;margin:0 0 8px 0;">Windows Museum · Collector\'s Edition — Press Release</h2><p>Experience <b>nine iconic generations</b> of Microsoft Windows right in your browser, from <i>Windows 1.0 (1985)</i> through <i>Windows 11 Fluent 2</i>.</p><ul style="margin:8px 0;"><li><b>Live OS-Bound Registry Editor:</b> Edit DWORDs or merge <code>.reg</code> tweaks live.</li><li><b>Rich-Text WordPad:</b> Full RTL/LTR Persian (<i>Vazirmatn</i>) & English editing with VFS image embedding.</li><li><b>Multi-Era Disk Defragmenter:</b> Hypnotic Win 98 64x28 cluster grid, XP MMC strips & Win 11 SSD TRIM.</li></ul><p style="color:#475569;">Curated by <b>Hossein Eslami</b> (RestES098).</p>',
        ) +
        '}}',
      createdAt: now,
      modifiedAt: now,
    },
    'seed-doc-starter-zip': {
      id: 'seed-doc-starter-zip',
      name: 'Museum_Starter_Pack.zip',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_IDS.documents,
      content: bytesToZipDataUrl(
        createZipBytesSync([
          {
            path: 'Museum_Welcome.txt',
            data: encodeUtf8Bytes(
              [
                'Windows Museum · Collector\'s Edition — Starter Pack (.ZIP)',
                '--------------------------------------------',
                'This is a genuine standards-compliant PKZIP archive with IEEE CRC-32.',
                'Download it to your real PC and open it in Windows Explorer, macOS, or 7-Zip!',
              ].join('\r\n'),
            ),
          },
          {
            path: 'Retro_Tips_1998.txt',
            data: encodeUtf8Bytes(
              [
                'Retro Tips (1998)',
                '-----------------',
                '- Press F inside SkiFree 1991 to outrun the 2000m Yeti.',
                '- Open Archive Studio 3.30 to run a real CRC-32 Integrity Test.',
                '- Send a BUZZ!!! inside Classic Messenger 2005!',
              ].join('\r\n'),
            ),
          },
        ]),
      ),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-doc-contacts-crd': {
      id: 'seed-doc-contacts-crd',
      name: 'Contacts_1992.crd',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.documents,
      content: JSON.stringify(
        [
          { id: 'c1', index: 'Museum Helpdesk', phone: '555-0195', body: 'Windows Museum · Collector\'s Edition Curator Desk\nAsk about hidden Easter eggs & Quests!' },
          { id: 'c2', index: 'BBS Dial-Up 1985', phone: '555-2400', body: '2400 BAUD Hayes-compatible line.\nOpen Win 1.0 Browser to dial in.' },
          { id: 'c3', index: 'ISP 56k Support', phone: '555-5600', body: 'V.90 Modem Line — do not pick up the kitchen phone while downloading!' },
          { id: 'c4', index: 'Redmond Time Check', phone: '555-1992', body: 'Windows 3.1 shipped April 6, 1992 with TrueType fonts & Minesweeper.' },
          { id: 'c5', index: 'Pizza Hotline 1998', phone: '555-1337', body: 'Late-night LAN party supply line.\nExtra cheese, 0% packet loss.' },
        ],
        null,
        2,
      ),
      createdAt: now,
      modifiedAt: now,
    },
    'seed-doc-xp-movie': {
      id: 'seed-doc-xp-movie',
      name: 'XP_Memories_Demo.mswmm',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_IDS.documents,
      content: JSON.stringify(
        {
          version: '2.1',
          clips: [
            { id: 'clip-1', kind: 'title', title: 'Windows Museum · Collector\'s Edition', caption: 'Memories from Windows XP (2001)', durationSec: 3, transition: 'crossfade', effect: 'none', bgColor: '#0B4BB5' },
            { id: 'clip-2', kind: 'title', title: 'Create & Share', caption: 'Import MS Paint art or PC photos into C:\\Pictures!', durationSec: 3, transition: 'iris', effect: 'none', bgColor: '#155E75' },
            { id: 'clip-3', kind: 'title', title: 'Directed by You', caption: 'Exported with Windows Movie Maker 2.1', durationSec: 3, transition: 'wipe', effect: 'cool', bgColor: '#1E3A8A' },
          ],
        },
        null,
        2,
      ),
      createdAt: now,
      modifiedAt: now,
    },
    /* Phase 5G-2B: Real Writable Multi-Partition Hard Disks D: & E: */
    [VFS_PARTITION_D_ID]: {
      id: VFS_PARTITION_D_ID,
      name: 'Games & Archive (D:)',
      kind: 'drive',
      parentId: null,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    'd-games-folder': {
      id: 'd-games-folder',
      name: 'Games_98',
      kind: 'folder',
      parentId: VFS_PARTITION_D_ID,
      createdAt: now,
      modifiedAt: now,
    },
    'd-exe-hover': {
      id: 'd-exe-hover',
      name: 'HOVER.EXE',
      kind: 'file',
      fileType: 'exe',
      parentId: 'd-games-folder',
      createdAt: now,
      modifiedAt: now,
      props: { launchHover: true, sizeBytes: 642_048 },
    },
    'd-exe-pinball': {
      id: 'd-exe-pinball',
      name: 'PINBALL.EXE',
      kind: 'file',
      fileType: 'exe',
      parentId: 'd-games-folder',
      createdAt: now,
      modifiedAt: now,
      props: { appLaunch: 'pinball', sizeBytes: 282_624 },
    },
    'd-exe-chess': {
      id: 'd-exe-chess',
      name: 'CHESS.EXE',
      kind: 'file',
      fileType: 'exe',
      parentId: 'd-games-folder',
      createdAt: now,
      modifiedAt: now,
      props: { appLaunch: 'chesstitans', sizeBytes: 915_456 },
    },
    'd-rtf-win98': {
      id: 'd-rtf-win98',
      name: 'Win98_Secrets.rtf',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Tahoma;}}\\f0\\fs22\\b Windows 98 SE Secrets & Easter Eggs\\b0\\par\\par - Open Hover! 1995 from D:\\\\Games_98\\\\HOVER.EXE or F:\\\\FUNSTUFF\\\\HOVER.EXE\\par - Try creating a folder named CON or NUL to see the classic MS-DOS reserved device error.\\par - Launch CD Burning ROM to mount real audio/data discs onto Optical Drive F:.\\par}',
      createdAt: now,
      modifiedAt: now,
    },
    'd-rtf-xp': {
      id: 'd-rtf-xp',
      name: 'XP_Modding_Guide.rtf',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Tahoma;}}\\f0\\fs22\\b Windows XP Modding & Visual Style Guide\\b0\\par\\par - Switch between Luna Blue, Olive Green, Silver, Royale & Classic themes.\\par - Open Windows Media Player 10 to enjoy Battery, Bars & Waves, and Alchemy visualizers.\\par - Type xyzzy + Shift inside Minesweeper to peek at the legendary 2x2 top-left corner pixel!\\par}',
      createdAt: now,
      modifiedAt: now,
    },
    'd-rtf-vista': {
      id: 'd-rtf-vista',
      name: 'Vista_Aero_Manual.rtf',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Segoe UI;}}\\f0\\fs22\\b Windows Vista Aero & Media Player 11 Manual\\b0\\par\\par - WMP 11 introduced Obsidian Aero Glass & the Advanced Tag Editor.\\par - Press Win+Tab for Flip 3D or inspect DreamScene live 60fps desktop wallpapers.\\par}',
      createdAt: now,
      modifiedAt: now,
    },
    'd-rtf-blueprint': {
      id: 'd-rtf-blueprint',
      name: 'Windows_Museum_Blueprint.rtf',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Segoe UI;}}\\f0\\fs22\\b Windows Museum · Collector\'s Edition — Curator Blueprint\\b0\\par\\par Architected with React, TypeScript, Shared Persistent VFS, IndexedDB Media Library, and 100% client-side Web Audio DSP synthesis.\\par Curator: Hossein Eslami (RestES098)\\par}',
      createdAt: now,
      modifiedAt: now,
    },
    'd-zip-wall98': {
      id: 'd-zip-wall98',
      name: 'Retro_Wallpapers_98.zip',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: bytesToZipDataUrl(
        createZipBytesSync([
          { path: 'README_WALLS.txt', data: encodeUtf8Bytes('Windows 98 SE Retro Wallpaper Pack\r\nExplore E:\\Media for viewable SVG posters!\r\n') },
          { path: 'palette.ini', data: encodeUtf8Bytes('[Clouds98]\r\nSky=#3B82F6\r\nTeal=#008080\r\nAccent=#000080\r\n') },
        ]),
      ),
      createdAt: now,
      modifiedAt: now,
    },
    'd-zip-xp-tools': {
      id: 'd-zip-xp-tools',
      name: 'XP_Tools_Pack.zip',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: bytesToZipDataUrl(
        createZipBytesSync([
          { path: 'XP_TIPS.txt', data: encodeUtf8Bytes('Windows XP Power Pack\r\n- Try msconfig, eventvwr.msc, and winamp!\r\n') },
          { path: 'boot_note.ini', data: encodeUtf8Bytes('[boot loader]\r\ntimeout=3\r\ndefault=multi(0)disk(0)rdisk(0)partition(1)\\WINDOWS\r\n') },
        ]),
      ),
      createdAt: now,
      modifiedAt: now,
    },
    'd-zip-dev': {
      id: 'd-zip-dev',
      name: 'Museum_Dev_Bundle.zip',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: bytesToZipDataUrl(
        createZipBytesSync([
          { path: 'manifest.json', data: encodeUtf8Bytes('{"name":"Windows Museum","version":"3.0","phase":"5G-2B"}') },
          { path: 'HELLO.BAT', data: encodeUtf8Bytes('@echo off\r\necho Hello from Museum Dev Bundle!\r\n') },
        ]),
      ),
      createdAt: now,
      modifiedAt: now,
    },
    'd-reg-perf': {
      id: 'd-reg-perf',
      name: 'Classic_Perf_Boost.reg',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: [
        'Windows Registry Editor Version 5.00',
        '',
        '[HKEY_CURRENT_USER\\Software\\WindowsMuseum\\Simulator]',
        '"ShowSeconds"=dword:00000001',
        '"ShowFileExtensions"=dword:00000001',
        '"MouseTrails"=dword:00000000',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'd-bat-diag': {
      id: 'd-bat-diag',
      name: 'System_Diagnostics.bat',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: [
        '@ECHO OFF',
        'ECHO === Windows Museum · Collector\'s Edition Diagnostics ===',
        'VER',
        'DIR C:\\',
        'DIR D:\\',
        'DIR E:\\',
        'ECHO Diagnostics complete.',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'd-crd-vip': {
      id: 'd-crd-vip',
      name: 'Museum_VIP_Contacts.crd',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: JSON.stringify(
        [
          { id: 'v1', index: 'Canyon Jazz Studio', phone: '555-1992', body: 'Check E:\\CANYON.MID inside Media Player 3.1 or WMP 6.4!' },
          { id: 'v2', index: 'Hover Arena Ops', phone: '555-1995', body: 'Drive D:\\Games_98\\HOVER.EXE or Run: hover' },
          { id: 'v3', index: 'OOBE Sound Desk', phone: '555-2001', body: 'Listen to E:\\XP_Welcome_Title.wma in WMP 10!' },
        ],
        null,
        2,
      ),
      createdAt: now,
      modifiedAt: now,
    },
    [VFS_PARTITION_E_ID]: {
      id: VFS_PARTITION_E_ID,
      name: 'Media Vault (E:)',
      kind: 'drive',
      parentId: null,
      createdAt: now,
      modifiedAt: now,
      systemFolder: true,
    },
    'e-mid-passport': {
      id: 'e-mid-passport',
      name: 'PASSPORT.MID',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_E_ID,
      content: '__MUSEUM_TRACK__:passport-mid',
      createdAt: now,
      modifiedAt: now,
      props: { sizeBytes: 42_180 },
    },
    'e-mid-canyon': {
      id: 'e-mid-canyon',
      name: 'CANYON.MID',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_E_ID,
      content: '__MUSEUM_TRACK__:canyon-mid',
      createdAt: now,
      modifiedAt: now,
      props: { sizeBytes: 33_883 },
    },
    'e-mid-clouds': {
      id: 'e-mid-clouds',
      name: 'CLOUDS.MID',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_E_ID,
      content: '__MUSEUM_TRACK__:clouds-mid',
      createdAt: now,
      modifiedAt: now,
      props: { sizeBytes: 29_440 },
    },
    'e-mid-onestop': {
      id: 'e-mid-onestop',
      name: 'ONESTOP.MID',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_E_ID,
      content: '__MUSEUM_TRACK__:onestop-mid',
      createdAt: now,
      modifiedAt: now,
      props: { sizeBytes: 40_077 },
    },
    'e-wma-xp-title': {
      id: 'e-wma-xp-title',
      name: 'XP_Welcome_Title.wma',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_E_ID,
      content: '__MUSEUM_TRACK__:xp-welcome-wma',
      createdAt: now,
      modifiedAt: now,
      props: { sizeBytes: 5_260_124 },
    },
    'e-mid-flourish': {
      id: 'e-mid-flourish',
      name: 'FLOURISH.MID',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_E_ID,
      content: '__MUSEUM_TRACK__:flourish-mid',
      createdAt: now,
      modifiedAt: now,
      props: { sizeBytes: 24_576 },
    },
    'e-mid-town': {
      id: 'e-mid-town',
      name: 'TOWN.MID',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_E_ID,
      content: '__MUSEUM_TRACK__:town-mid',
      createdAt: now,
      modifiedAt: now,
      props: { sizeBytes: 28_672 },
    },
    'e-svg-retro98': {
      id: 'e-svg-retro98',
      name: 'Retro_98_Poster.svg',
      kind: 'file',
      fileType: 'image',
      parentId: VFS_PARTITION_E_ID,
      content: `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#008080"/><stop offset="100%" stop-color="#000080"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/><rect x="60" y="70" width="680" height="360" fill="#C0C0C0" stroke="#000" stroke-width="6"/><rect x="74" y="84" width="652" height="44" fill="#000080"/><text x="95" y="114" fill="#FFF" font-family="Tahoma,sans-serif" font-size="24" font-weight="bold">Windows 98 SE — Museum Poster</text><circle cx="400" cy="275" r="95" fill="#0284C7"/><path d="M350 235h44v44h-44zm56 0h44v44h-44zm-56 56h44v44h-44zm56 0h44v44h-44z" fill="#FFF"/></svg>')}`,
      createdAt: now,
      modifiedAt: now,
    },
    'e-svg-xp-bliss': {
      id: 'e-svg-xp-bliss',
      name: 'XP_Bliss_HDR.svg',
      kind: 'file',
      fileType: 'image',
      parentId: VFS_PARTITION_E_ID,
      content: `data:image/svg+xml;utf8,${encodeURIComponent(BLISS_SKETCH_SVG)}`,
      createdAt: now,
      modifiedAt: now,
    },
    'e-svg-vista': {
      id: 'e-svg-vista',
      name: 'Vista_Crystal_Prism.svg',
      kind: 'file',
      fileType: 'image',
      parentId: VFS_PARTITION_E_ID,
      content: `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><radialGradient id="a" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#38BDF8"/><stop offset="55%" stop-color="#0F766E"/><stop offset="100%" stop-color="#020617"/></radialGradient></defs><rect width="800" height="500" fill="url(#a)"/><path d="M0 360 Q260 220 520 340 T800 280 L800 500 L0 500Z" fill="#22C55E" opacity="0.32"/><circle cx="400" cy="215" r="110" fill="#FFFFFF" opacity="0.14" stroke="#E0F2FE" stroke-width="2"/><text x="400" y="455" text-anchor="middle" fill="#E0F2FE" font-family="Segoe UI,sans-serif" font-size="24">Vista Aero Crystal Prism</text></svg>')}`,
      createdAt: now,
      modifiedAt: now,
    },
    'e-svg-win7': {
      id: 'e-svg-win7',
      name: 'Win7_Harmony_Sketch.svg',
      kind: 'file',
      fileType: 'image',
      parentId: VFS_PARTITION_E_ID,
      content: `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="h" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0284C7"/><stop offset="60%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#1E3A8A"/></linearGradient></defs><rect width="800" height="500" fill="url(#h)"/><path d="M0 380 C200 180 420 420 800 180" stroke="#E0F2FE" stroke-width="18" fill="none" opacity="0.35"/><path d="M0 420 C240 240 480 440 800 220" stroke="#7DD3FC" stroke-width="10" fill="none" opacity="0.5"/><text x="400" y="455" text-anchor="middle" fill="#FFF" font-family="Segoe UI,sans-serif" font-size="26">Windows 7 Harmony</text></svg>')}`,
      createdAt: now,
      modifiedAt: now,
    },
    'e-svg-win11': {
      id: 'e-svg-win11',
      name: 'Win11_Bloom_Concept.svg',
      kind: 'file',
      fileType: 'image',
      parentId: VFS_PARTITION_E_ID,
      content: `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><radialGradient id="b" cx="50%" cy="55%" r="60%"><stop offset="0%" stop-color="#60A5FA"/><stop offset="50%" stop-color="#1D4ED8"/><stop offset="100%" stop-color="#0F172A"/></radialGradient></defs><rect width="800" height="500" fill="url(#b)"/><ellipse cx="400" cy="250" rx="180" ry="120" fill="#3B82F6" opacity="0.45"/><ellipse cx="420" cy="235" rx="130" ry="90" fill="#93C5FD" opacity="0.45"/><ellipse cx="380" cy="260" rx="85" ry="60" fill="#DBEAFE" opacity="0.55"/></svg>')}`,
      createdAt: now,
      modifiedAt: now,
    },
    'e-m3u-90s': {
      id: 'e-m3u-90s',
      name: '90s_Golden_Hits.m3u',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_E_ID,
      content: ['#EXTM3U', '#PLAYLIST:90s Golden MIDI Hits', '#EXTINF:18,Windows 3.1 MIDI - PASSPORT.MID', 'PASSPORT.MID', '#EXTINF:20,Windows 3.1/95 MIDI - CANYON.MID', 'CANYON.MID', '#EXTINF:18,Windows 95 MIDI - CLOUDS.MID', 'CLOUDS.MID', '#EXTINF:22,Windows 98 SE MIDI - ONESTOP.MID', 'ONESTOP.MID'].join('\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'e-m3u-ost': {
      id: 'e-m3u-ost',
      name: 'Windows_History_OST.m3u',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_E_ID,
      content: ['#EXTM3U', '#PLAYLIST:Windows History OST', '#EXTINF:24,Windows XP OOBE - XP_Welcome_Title.wma', 'XP_Welcome_Title.wma', '#EXTINF:18,Windows XP MIDI - FLOURISH.MID', 'FLOURISH.MID', '#EXTINF:18,Windows XP MIDI - TOWN.MID', 'TOWN.MID', '#EXTINF:12,Winamp 2.91 Museum - Llama Whip Intro', 'Winamp_Demo_Intro.wav'].join('\n'),
      createdAt: now,
      modifiedAt: now,
    },
    // --- Phase 5G-2C Curated Gems across D:, E:, C:\Windows & G: ---
    'd-scr-maze': {
      id: 'd-scr-maze',
      name: '3D_Maze.scr',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: '__SCR__:maze3d',
      createdAt: now,
      modifiedAt: now,
    },
    'd-scr-pipes': {
      id: 'd-scr-pipes',
      name: '3D_Pipes.scr',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: '__SCR__:pipes',
      createdAt: now,
      modifiedAt: now,
    },
    'd-scr-starfield': {
      id: 'd-scr-starfield',
      name: 'Starfield.scr',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: '__SCR__:starfield',
      createdAt: now,
      modifiedAt: now,
    },
    'd-thm-space': {
      id: 'd-thm-space',
      name: 'Plus98_Space.thm',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: '[Theme]\r\nDisplayName=Microsoft Plus! Space\r\nAccent=#1E3A8A\r\nWallpaper=Starfield\r\nSoundScheme=95\r\n',
      createdAt: now,
      modifiedAt: now,
    },
    'd-thm-insidepc': {
      id: 'd-thm-insidepc',
      name: 'Plus98_InsidePC.thm',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: '[Theme]\r\nDisplayName=Microsoft Plus! Inside Your PC\r\nAccent=#0F766E\r\nWallpaper=Circuit\r\nSoundScheme=95\r\n',
      createdAt: now,
      modifiedAt: now,
    },
    'd-thm-creatures': {
      id: 'd-thm-creatures',
      name: 'Plus98_Creatures.thm',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: '[Theme]\r\nDisplayName=Microsoft Plus! Mystery Creatures\r\nAccent=#6D28D9\r\nWallpaper=Castle\r\nSoundScheme=95\r\n',
      createdAt: now,
      modifiedAt: now,
    },
    'd-exe-inkball': {
      id: 'd-exe-inkball',
      name: 'INKBALL.EXE',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_PARTITION_D_ID,
      content: 'MZ Windows Vista InkBall Physics Game Launcher',
      props: { appLaunch: 'inkball', sizeBytes: 512_000 },
      createdAt: now,
      modifiedAt: now,
    },
    'd-exe-mahjong': {
      id: 'd-exe-mahjong',
      name: 'MAHJONG.EXE',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_PARTITION_D_ID,
      content: 'MZ Windows Vista Mahjong Titans Launcher',
      props: { appLaunch: 'mahjong', sizeBytes: 486_400 },
      createdAt: now,
      modifiedAt: now,
    },
    'd-exe-tinker': {
      id: 'd-exe-tinker',
      name: 'TINKER.EXE',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_PARTITION_D_ID,
      content: 'MZ Windows Vista Ultimate Extra Microsoft Tinker Launcher',
      props: { appLaunch: 'tinker', sizeBytes: 642_048 },
      createdAt: now,
      modifiedAt: now,
    },
    'd-exe-hearts': {
      id: 'd-exe-hearts',
      name: 'MSHEARTS.EXE',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_PARTITION_D_ID,
      content: 'MZ The Microsoft Hearts Network Launcher',
      props: { appLaunch: 'hearts', sizeBytes: 215_040 },
      createdAt: now,
      modifiedAt: now,
    },
    'd-scr-bubbles': {
      id: 'd-scr-bubbles',
      name: 'Bubbles.scr',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: '__SCR__:bubbles',
      createdAt: now,
      modifiedAt: now,
    },
    'd-scr-ribbons': {
      id: 'd-scr-ribbons',
      name: 'Ribbons.scr',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: '__SCR__:ribbons',
      createdAt: now,
      modifiedAt: now,
    },
    'd-scr-text3d': {
      id: 'd-scr-text3d',
      name: '3D_Text.scr',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: '__SCR__:text3d',
      createdAt: now,
      modifiedAt: now,
    },
    'd-scr-flowerbox': {
      id: 'd-scr-flowerbox',
      name: '3D_FlowerBox.scr',
      kind: 'file',
      fileType: 'system',
      parentId: VFS_PARTITION_D_ID,
      content: '__SCR__:flowerbox',
      createdAt: now,
      modifiedAt: now,
    },
    'd-txt-win95-credits': {
      id: 'd-txt-win95-credits',
      name: 'Win95_Credits_Secret.txt',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: [
        'WINDOWS 95 / 98 SE LEGENDARY DEVELOPER CREDITS',
        '===============================================',
        '',
        'Did you know? In Windows 95, creating a New Folder on the Desktop',
        'and renaming it to:',
        '',
        "  and now, the moment you've all been waiting for",
        '',
        '(then renaming it to "we proudly present for your viewing pleasure"',
        'and "The Microsoft Windows 95 Product Team!") launched a secret',
        '3D Starfield credits roll!',
        '',
        'In Windows Museum · Collector\'s Edition, try renaming ANY folder to:',
        "  and now, the moment you've all been waiting for",
        'or open Run and type:  credits95',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'd-txt-ilovebunny32': {
      id: 'd-txt-ilovebunny32',
      name: 'ILOVEBUNNY32_Beta_Note.txt',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: [
        'Historical Note: Inside Windows 95/98 Engineering (Chicago / Memphis)',
        '-------------------------------------------------------------------',
        '- Early builds carried quirky team references, hidden credits, and',
        '  playful test files such as the classic Hover! bumper-car maze.',
        '- Reserved MS-DOS device names (CON, PRN, AUX, NUL, COM1, LPT1)',
        '  still cannot be used as file or folder names in Windows today!',
        '- Check out C:\\Windows\\JDBGMGR.EXE for the famous 2002 Bear icon.',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'd-reg-xp-powertoys': {
      id: 'd-reg-xp-powertoys',
      name: 'XP_PowerToys_Tweak.reg',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_D_ID,
      content: [
        'Windows Registry Editor Version 5.00',
        '',
        '; Classic Windows XP PowerToys / Tweak UI inspiration preset',
        '[HKEY_CURRENT_USER\\Control Panel\\Desktop]',
        '"ShowSecondsInSystemClock"=dword:00000001',
        '',
        '[HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced]',
        '"HideFileExt"=dword:00000000',
      ].join('\r\n'),
      createdAt: now,
      modifiedAt: now,
    },
    'win-exe-jdbgmgr': {
      id: 'win-exe-jdbgmgr',
      name: 'JDBGMGR.EXE',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_WINDOWS_ID,
      content: 'MZ Microsoft Debugger Registrar for Java (Classic Bear Icon)',
      props: { easterEgg: 'bear', sizeBytes: 15_360 },
      createdAt: now,
      modifiedAt: now,
    },
    'g-exe-jdbgmgr': {
      id: 'g-exe-jdbgmgr',
      name: 'JDBGMGR.EXE',
      kind: 'file',
      fileType: 'exe',
      parentId: VFS_ROOT_E_ID,
      content: 'MZ Microsoft Debugger Registrar for Java (Classic Bear Icon)',
      props: { easterEgg: 'bear', sizeBytes: 15_360 },
      createdAt: now,
      modifiedAt: now,
    },
    'e-rtf-vista-extras': {
      id: 'e-rtf-vista-extras',
      name: 'Vista_Ultimate_Extras_Notes.rtf',
      kind: 'file',
      fileType: 'text',
      parentId: VFS_PARTITION_E_ID,
      content:
        '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Segoe UI;}}\\f0\\fs22\\b Windows Vista Ultimate Extras (2007)\\b0\\par\\par - \\b InkBall\\b0 : Draw dark ink bounce walls to guide colored balls into matching holes! Launch D:\\\\INKBALL.EXE or Games Explorer.\\par - \\b Chess Titans\\b0 : Full 3D Aero Crystal Glass Staunton chess.\\par - \\b DreamScene\\b0 : Live animated wallpapers on the Aero desktop.\\par - \\b Hold Em & Tinker\\b0 : Iconic Ultimate Extras showcase companions.\\par}',
      createdAt: now,
      modifiedAt: now,
    },
    'e-svg-bliss-tribute': {
      id: 'e-svg-bliss-tribute',
      name: 'Bliss_Vector_Tribute.svg',
      kind: 'file',
      fileType: 'image',
      parentId: VFS_PARTITION_E_ID,
      content: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E40AF"/><stop offset="52%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#BFDBFE"/></linearGradient><linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#84CC16"/><stop offset="60%" stop-color="#22C55E"/><stop offset="100%" stop-color="#15803D"/></linearGradient><linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4ADE80"/><stop offset="100%" stop-color="#166534"/></linearGradient></defs><rect width="800" height="500" fill="url(#sky)"/><g fill="#FFFFFF" opacity="0.88"><ellipse cx="160" cy="96" rx="90" ry="24"/><ellipse cx="215" cy="82" rx="64" ry="22"/><ellipse cx="560" cy="118" rx="110" ry="26"/><ellipse cx="620" cy="100" rx="70" ry="22"/><ellipse cx="420" cy="64" rx="58" ry="15"/></g><path d="M0 300 Q220 205 460 280 Q660 345 800 250 L800 500 L0 500 Z" fill="url(#hill2)"/><path d="M0 345 Q290 255 560 340 Q700 385 800 325 L800 500 L0 500 Z" fill="url(#hill1)"/><text x="28" y="472" fill="#FFFFFF" opacity="0.8" font-family="Tahoma, sans-serif" font-size="16" font-weight="bold">Bliss Vector Tribute — Windows Museum · Collector\'s Edition</text></svg>',
      ),
      createdAt: now,
      modifiedAt: now,
    },
    'e-svg-aero-prism': {
      id: 'e-svg-aero-prism',
      name: 'Aero_Glass_Prism.svg',
      kind: 'file',
      fileType: 'image',
      parentId: VFS_PARTITION_E_ID,
      content: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#042F2E"/><stop offset="48%" stop-color="#0369A1"/><stop offset="100%" stop-color="#0F172A"/></linearGradient><linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#22D3EE" stop-opacity="0.75"/><stop offset="50%" stop-color="#A3E635" stop-opacity="0.55"/><stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/></linearGradient><linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.55"/><stop offset="100%" stop-color="#38BDF8" stop-opacity="0.12"/></linearGradient></defs><rect width="800" height="500" fill="url(#bg)"/><path d="M-20 340 Q240 160 820 260 L820 390 Q340 240 -20 420 Z" fill="url(#beam)"/><polygon points="400,82 558,364 242,364" fill="url(#glass)" stroke="#E0F2FE" stroke-width="3"/><polygon points="400,118 518,340 400,300" fill="#FFFFFF" opacity="0.18"/><circle cx="400" cy="260" r="145" fill="none" stroke="#7DD3FC" stroke-opacity="0.28" stroke-width="1.5"/><text x="32" y="468" fill="#E0F2FE" opacity="0.82" font-family="Segoe UI, sans-serif" font-size="16" font-weight="600">Aero Glass Prism — Vista &amp; Win 7 Study</text></svg>',
      ),
      createdAt: now,
      modifiedAt: now,
    },
  };
}

let seededOnce = false;

function mirrorToStorage(nodes: Record<string, VFSNode>): void {
  try {
    const serialized = JSON.stringify({ version: 1, updatedAt: Date.now(), nodes });
    if (serialized.length <= MAX_TOTAL_VFS_BYTES + 400_000) {
      localStorage.setItem(VFS_STORAGE_KEY, serialized);
    }
  } catch {
    /* ignore quota errors cleanly */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VFS_CHANGE_EVENT, { detail: { count: Object.keys(nodes).length } }));
  }
}

export function ensurePhase5B1Seeds(): void {
  if (seededOnce) return;
  seededOnce = true;

  const current = useVFS.getState().nodes;
  const additions = makeSeedAdditions(Date.now());
  let changed = false;
  const merged: Record<string, VFSNode> = { ...current };
  for (const [id, node] of Object.entries(additions)) {
    if (!merged[id]) {
      merged[id] = node;
      changed = true;
    }
  }
  if (changed) {
    useVFS.setState({ nodes: merged });
  }
  mirrorToStorage(useVFS.getState().nodes);
}

function resolveIdOrPath(idOrPath: string, era: EraId = '11'): string | null {
  const nodes = useVFS.getState().nodes;
  if (nodes[idOrPath]) return idOrPath;
  const upper = idOrPath.trim().toUpperCase().replace(/\\+$/, '');
  if (upper === 'D:') return VFS_PARTITION_D_ID;
  if (upper === 'E:') return VFS_PARTITION_E_ID;
  if (upper === 'F:') return VFS_OPTICAL_F_ID;
  if (upper === 'G:') return VFS_USB_G_ID;
  if (upper === 'C:\\DOWNLOADS') return VFS_DOWNLOADS_ID;
  if (upper === 'C:\\MUSIC') return VFS_MUSIC_ID;
  if (upper === 'C:\\VIDEOS') return VFS_VIDEOS_ID;
  if (upper === 'C:\\WINDOWS') return VFS_WINDOWS_ID;
  if (upper === 'C:\\DOCUMENTS' || upper === 'C:\\MY DOCUMENTS') return VFS_IDS.documents;
  if (upper === 'C:\\DESKTOP') return VFS_IDS.desktop;
  if (upper === 'C:\\PICTURES') return VFS_IDS.pictures;
  const hit = kernelResolvePath(nodes, idOrPath, era);
  return hit && nodes[hit.id] ? hit.id : null;
}

/**
 * Resolves relative paths (., .., Desktop\file.txt), absolute paths (C:\Documents\...),
 * and drive switches (C:, D:, E:) case-insensitively across the shared VFS.
 */
export function resolveRelativePath(
  cwdId: string,
  inputPath: string,
  era: EraId = '11',
): string | null {
  const raw = inputPath.trim().replace(/^"(.*)"$/, '$1').trim();
  if (!raw) return cwdId;
  const nodes = useVFS.getState().nodes;

  const direct = resolveIdOrPath(raw, era);
  if (direct && !raw.startsWith('.')) return direct;

  const norm = raw.replace(/\//g, '\\');
  const driveOnly = /^([a-zA-Z]):\\?$/.exec(norm);
  if (driveOnly) {
    const letter = driveOnly[1].toUpperCase();
    if (letter === 'C') return VFS_IDS.rootC;
    if (letter === 'D') return nodes[VFS_PARTITION_D_ID] ? VFS_PARTITION_D_ID : VFS_IDS.rootD;
    if (letter === 'E') return nodes[VFS_PARTITION_E_ID] ? VFS_PARTITION_E_ID : VFS_ROOT_E_ID;
    if (letter === 'F') return VFS_OPTICAL_F_ID;
    if (letter === 'G' && nodes[VFS_USB_G_ID]) return VFS_USB_G_ID;
    return null;
  }

  let cursor = cwdId && nodes[cwdId] ? cwdId : VFS_IDS.rootC;
  let rest = norm;
  const absMatch = /^([a-zA-Z]):\\(.*)$/.exec(norm);
  if (absMatch) {
    const letter = absMatch[1].toUpperCase();
    cursor =
      letter === 'D'
        ? VFS_PARTITION_D_ID
        : letter === 'E'
          ? VFS_PARTITION_E_ID
          : letter === 'F'
            ? VFS_OPTICAL_F_ID
            : letter === 'G'
              ? VFS_USB_G_ID
              : VFS_IDS.rootC;
    if (!nodes[cursor]) return null;
    rest = absMatch[2];
  } else if (norm.startsWith('\\')) {
    cursor = VFS_IDS.rootC;
    rest = norm.slice(1);
  }

  const parts = rest.split('\\').filter(Boolean).slice(0, 64);
  for (const seg of parts) {
    if (seg === '.') continue;
    if (seg === '..') {
      const parent = nodes[cursor]?.parentId;
      if (parent && nodes[parent]) cursor = parent;
      continue;
    }
    const low = seg.toLowerCase();
    const match = Object.values(nodes).find((n) => {
      if (n.parentId !== cursor) return false;
      const disp = getDisplayName(n, era).toLowerCase();
      return (
        n.name.toLowerCase() === low ||
        disp === low ||
        (low === 'documents' && n.id === VFS_IDS.documents) ||
        (low === 'my documents' && n.id === VFS_IDS.documents)
      );
    });
    if (!match) return null;
    cursor = match.id;
  }
  return nodes[cursor] ? cursor : null;
}

export function getNode(idOrPath: string): VFSNode | undefined {
  const id = resolveIdOrPath(idOrPath);
  return id ? useVFS.getState().nodes[id] : undefined;
}

export function getVfsPath(id: string | undefined | null, era: EraId = '11'): string {
  if (!id) return 'C:\\Desktop';
  const nodes = useVFS.getState().nodes;
  if (id === VFS_PARTITION_D_ID) return 'D:\\';
  if (id === VFS_PARTITION_E_ID) return 'E:\\';
  if (id === VFS_OPTICAL_F_ID) return era === '3.1' ? 'E:\\' : 'F:\\';
  if (id === VFS_USB_G_ID) return 'G:\\';
  const node = nodes[id];
  if (!node) return 'C:\\Desktop';
  if (node.parentId === VFS_PARTITION_D_ID) return `D:\\${node.name}`;
  if (node.parentId === VFS_PARTITION_E_ID) return `E:\\${node.name}`;
  if (node.parentId === VFS_USB_G_ID) return `G:\\${node.name}`;
  if (node.parentId === 'd-games-folder') return `D:\\Games_98\\${node.name}`;
  return getKernelPath(nodes, id, era);
}

export function listDir(dirIdOrPath: string, era: EraId = '11', includeHidden = false): VFSNode[] {
  const id = resolveIdOrPath(dirIdOrPath, era);
  if (!id) return [];
  const nodes = useVFS.getState().nodes;
  const list = Object.values(nodes).filter((n) => n.parentId === id);
  const filtered = includeHidden ? list : list.filter((n) => !n.props?.hiddenSystem);
  return filtered.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'folder' || a.kind === 'drive' ? -1 : 1;
    return getDisplayName(a, era).localeCompare(getDisplayName(b, era));
  });
}

export function readFile(idOrPath: string): string | null {
  const node = getNode(idOrPath);
  if (!node || node.kind !== 'file') return null;
  completeQuest('q-time-file');
  return node.content ?? '';
}

export function writeFile(idOrPath: string, content: string): boolean {
  const id = resolveIdOrPath(idOrPath);
  if (!id) return false;
  const prevBytes = getNodeSizeBytes(useVFS.getState().nodes, id);
  useVFS.getState().writeFile(id, content);
  const deltaGb = (content.length - prevBytes) / (1024 * 1024);
  if (Math.abs(deltaGb) >= 0.05) {
    adjustStorageUsedGb(deltaGb * 0.25);
  }
  mirrorToStorage(useVFS.getState().nodes);
  return true;
}

export function createFolder(parentIdOrPath: string, name: string): VFSNode | null {
  const parentId = resolveIdOrPath(parentIdOrPath) ?? VFS_IDS.desktop;
  const clean = name.trim();
  const reservedErr = checkReservedDeviceNameError(clean);
  if (reservedErr) {
    emitOsNotification({ title: 'Reserved Device Name', body: reservedErr, appName: 'Windows Shell', iconKind: 'system' });
    return null;
  }
  if (!isValidFilename(clean)) return null;
  const created = useVFS.getState().createFolder(parentId, clean);
  if (
    typeof window !== 'undefined' &&
    clean.toLowerCase() === "and now, the moment you've all been waiting for"
  ) {
    window.dispatchEvent(new CustomEvent('wes:open-retro-easter-egg', { detail: { mode: 'credits95' } }));
  }
  if (!internalReplaying) {
    recordVfsUndo({ kind: 'create', nodeId: created.id, label: created.name });
  }
  mirrorToStorage(useVFS.getState().nodes);
  return created;
}

export function createFile(
  parentIdOrPath: string,
  name: string,
  content = '',
  fileType?: VFSFileType,
): VFSNode | null {
  const parentId = resolveIdOrPath(parentIdOrPath) ?? VFS_IDS.desktop;
  const clean = name.trim();
  const reservedErr = checkReservedDeviceNameError(clean);
  if (reservedErr) {
    emitOsNotification({ title: 'Reserved Device Name', body: reservedErr, appName: 'Windows Shell', iconKind: 'system' });
    return null;
  }
  if (!isValidFilename(clean)) return null;
  const type = fileType ?? inferFileTypeFromName(clean);
  const created = useVFS.getState().createFile(parentId, clean, content, type);
  if (!internalReplaying) {
    recordVfsUndo({ kind: 'create', nodeId: created.id, label: created.name });
  }
  if (content.length > 0) {
    adjustStorageUsedGb(Math.max(0.05, content.length / (1024 * 1024) * 0.25));
  }
  mirrorToStorage(useVFS.getState().nodes);
  return created;
}

export function renameNode(id: string, newName: string): { error?: string } {
  const reservedErr = checkReservedDeviceNameError(newName);
  if (reservedErr) return { error: reservedErr };
  const oldName = useVFS.getState().nodes[id]?.name;
  const res = kernelRenameNode(useVFS.getState().nodes, id, newName);
  if (res.error) return res;
  useVFS.setState({ nodes: res.nodes });
  if (
    typeof window !== 'undefined' &&
    newName.trim().toLowerCase() === "and now, the moment you've all been waiting for"
  ) {
    window.dispatchEvent(new CustomEvent('wes:open-retro-easter-egg', { detail: { mode: 'credits95' } }));
  }
  if (!internalReplaying && oldName && oldName !== newName.trim()) {
    recordVfsUndo({ kind: 'rename', nodeId: id, oldName, newName: newName.trim(), label: newName.trim() });
  }
  mirrorToStorage(res.nodes);
  return {};
}

export function moveNodes(ids: string[], targetParentIdOrPath: string): number {
  const targetId = resolveIdOrPath(targetParentIdOrPath);
  if (!targetId) return 0;
  let moved = 0;
  let next = useVFS.getState().nodes;
  const undoMoves: Array<{ id: string; oldParentId: string; newParentId: string }> = [];
  for (const id of ids) {
    const oldParentId = next[id]?.parentId;
    const res = moveNode(next, id, targetId);
    if (!res.error) {
      next = res.nodes;
      moved += 1;
      if (oldParentId && oldParentId !== targetId) {
        undoMoves.push({ id, oldParentId, newParentId: targetId });
      }
    }
  }
  if (moved > 0) {
    useVFS.setState({ nodes: next });
    if (!internalReplaying && undoMoves.length > 0) {
      recordVfsUndo({ kind: 'move', moves: undoMoves, label: `${undoMoves.length} item(s)` });
    }
    mirrorToStorage(next);
  }
  return moved;
}

export function copyNodes(ids: string[], targetParentIdOrPath: string): VFSNode[] {
  const targetId = resolveIdOrPath(targetParentIdOrPath);
  if (!targetId) return [];
  const created: VFSNode[] = [];
  for (const id of ids) {
    const src = useVFS.getState().nodes[id];
    if (!src || src.systemFolder) continue;
    if (src.kind === 'file') {
      created.push(useVFS.getState().createFile(targetId, src.name, src.content ?? '', src.fileType ?? 'text'));
    } else if (src.kind === 'folder') {
      created.push(useVFS.getState().createFolder(targetId, src.name));
    }
  }
  mirrorToStorage(useVFS.getState().nodes);
  return created;
}

export function deleteToRecycleBin(id: string): void {
  const nodeName = useVFS.getState().nodes[id]?.name ?? id;
  const next = recycleNode(useVFS.getState().nodes, id);
  if (next !== useVFS.getState().nodes) {
    useVFS.setState({ nodes: next });
    if (!internalReplaying) {
      recordVfsUndo({ kind: 'delete', nodeId: id, label: nodeName });
    }
    mirrorToStorage(next);
  }
}

export function restoreFromRecycleBin(id: string): void {
  const next = restoreNode(useVFS.getState().nodes, id);
  useVFS.setState({ nodes: next });
  mirrorToStorage(next);
}

export function permanentlyDelete(id: string): void {
  const size = getNodeSizeBytes(useVFS.getState().nodes, id);
  const next = deleteForever(useVFS.getState().nodes, id);
  useVFS.setState({ nodes: next });
  if (size > 0) adjustStorageUsedGb(-(size / (1024 * 1024)) * 0.25);
  mirrorToStorage(next);
}

export function emptyRecycleBin(): void {
  const next = emptyRecycle(useVFS.getState().nodes);
  useVFS.setState({ nodes: next });
  mirrorToStorage(next);
}

export function setHidden(id: string, hidden: boolean): void {
  const cur = useVFS.getState().nodes;
  const node = cur[id];
  if (!node) return;
  const next = {
    ...cur,
    [id]: { ...node, props: { ...node.props, hiddenSystem: hidden }, modifiedAt: Date.now() },
  };
  useVFS.setState({ nodes: next });
  mirrorToStorage(next);
}

export function searchVfs(query: string): VFSNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return Object.values(useVFS.getState().nodes).filter((n) => {
    if (n.parentId === VFS_IDS.recycle || n.kind === 'drive') return false;
    return n.name.toLowerCase().includes(q) || (n.kind === 'file' && isTextNode(n) && (n.content ?? '').toLowerCase().includes(q));
  });
}

export async function importRealFiles(
  targetDirIdOrPath: string,
  fileList: FileList | File[],
  isFa = false,
): Promise<VFSNode[]> {
  const targetId = resolveIdOrPath(targetDirIdOrPath) ?? VFS_IDS.desktop;
  const files = Array.from(fileList);
  const imported: VFSNode[] = [];

  for (const file of files) {
    const ext = getFileExtension(file.name);
    const isMediaAudio = file.type.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'mid', 'm4a', 'flac'].includes(ext);
    const isMediaVideo = file.type.startsWith('video/') || ['mp4', 'webm'].includes(ext);
    const isZipArchive = ext === 'zip' || file.type === 'application/zip' || file.type === 'application/x-zip-compressed';

    if (isZipArchive) {
      const buf = new Uint8Array(await file.arrayBuffer());
      const content =
        buf.length <= MAX_PERSISTED_ZIP_BYTES
          ? bytesToZipDataUrl(buf)
          : `${RUNTIME_ZIP_PREFIX}${registerRuntimeZip(buf)}`;
      const node = createFile(targetId, file.name, content, 'system');
      if (node) imported.push(node);
      completeQuest('q-zip-master');
      continue;
    }

    if (isMediaAudio || isMediaVideo) {
      if (file.size > 80_000_000) {
        emitOsNotification({
          title: isFa ? 'حجم فایل زیاد است' : 'Media File Too Large',
          body: `${file.name} exceeds the 80 MB runtime media limit.`,
          appName: 'VFS File Bridge',
          iconKind: 'system',
        });
        continue;
      }
      const rid = registerRuntimeMedia(file, file.name, isMediaVideo ? 'video' : 'audio');
      const node = createFile(targetId, file.name, `__RUNTIME_MEDIA__:${rid}`, 'system');
      if (node) imported.push(node);
      continue;
    }

    if (file.size > MAX_IMPORT_FILE_BYTES) {
      emitOsNotification({
        title: isFa ? 'حجم فایل زیاد است' : 'File Too Large',
        body: isFa
          ? `${file.name} از حد مجاز ۱.۲ مگابایت بیشتر است.`
          : `${file.name} exceeds the 1.2 MB browser VFS limit.`,
        appName: 'VFS File Bridge',
        iconKind: 'system',
      });
      continue;
    }

    const usedBytes = getTotalUsedBytes();
    if (usedBytes + file.size > MAX_TOTAL_VFS_BYTES) {
      emitOsNotification({
        title: isFa ? 'فضای حافظه VFS پر است' : 'VFS Quota Reached',
        body: isFa
          ? 'برای افزودن فایل جدید، برخی فایل‌ها یا سطل زباله را پاک کنید.'
          : 'Delete unused files or empty Recycle Bin before importing more.',
        appName: 'VFS File Bridge',
        iconKind: 'system',
      });
      break;
    }

    const treatAsImage = file.type.startsWith('image/') || IMAGE_EXTS.has(ext);
    const content = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      if (treatAsImage) reader.readAsDataURL(file);
      else reader.readAsText(file);
    });

    if (!content && file.size > 0) continue;
    const node = createFile(targetId, file.name, content, treatAsImage ? 'image' : 'text');
    if (node) imported.push(node);
  }

  if (imported.length > 0) {
    emitOsNotification({
      title: isFa ? 'فایل وارد سیستم شد' : 'Imported to VFS',
      body: isFa
        ? `${imported.length} فایل در ${getVfsPath(targetId)} ذخیره شد.`
        : `Imported ${imported.length} file(s) into ${getVfsPath(targetId)}.`,
      appName: 'Windows Museum · Collector\'s Edition',
      iconKind: 'system',
    });
  }
  return imported;
}

export function exportNodeToRealPc(nodeId: string): boolean {
  const node = useVFS.getState().nodes[nodeId];
  if (!node || node.kind !== 'file') return false;
  try {
    const a = document.createElement('a');
    const zipBytes = node.name.toLowerCase().endsWith('.zip') ? resolveZipNodeBytes(node) : null;
    if (zipBytes) {
      const copy = new Uint8Array(zipBytes.byteLength);
      copy.set(zipBytes);
      a.href = URL.createObjectURL(new Blob([copy], { type: 'application/zip' }));
      window.setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } else if (isImageNode(node) && typeof node.content === 'string' && node.content.startsWith('data:image/')) {
      a.href = node.content;
    } else {
      const blob = new Blob([node.content ?? ''], { type: 'text/plain;charset=utf-8' });
      a.href = URL.createObjectURL(blob);
      window.setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
    a.download = node.name || 'document.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export function setCustomWallpaperDataUrl(dataUrl: string): void {
  completeQuest('q-paint-wallpaper');
  useRegistry.getState().setRegValue(SIM_REG_PATH, 'CustomWallpaper', {
    type: 'REG_SZ',
    data: dataUrl,
  });
}

export async function compressNodesToZip(
  nodeIds: string[],
  targetDirId: string,
  zipName: string,
): Promise<VFSNode | null> {
  const nodes = useVFS.getState().nodes;
  const entries: Array<{ path: string; data: Uint8Array }> = [];
  const collect = (id: string, prefix: string) => {
    const n = nodes[id];
    if (!n) return;
    if (n.kind === 'file') {
      entries.push({ path: `${prefix}${n.name}`, data: encodeUtf8Bytes(n.content ?? '') });
    } else if (n.kind === 'folder') {
      Object.values(nodes)
        .filter((c) => c.parentId === n.id)
        .forEach((child) => collect(child.id, `${prefix}${n.name}/`));
    }
  };
  nodeIds.forEach((id) => collect(id, ''));
  if (entries.length === 0) return null;
  const bytes = await createZipBytes(entries);
  const safeName = zipName.toLowerCase().endsWith('.zip') ? zipName : `${zipName}.zip`;
  const content =
    bytes.length <= MAX_PERSISTED_ZIP_BYTES
      ? bytesToZipDataUrl(bytes)
      : `${RUNTIME_ZIP_PREFIX}${registerRuntimeZip(bytes)}`;
  const created = createFile(targetDirId, safeName, content, 'system');
  if (created) completeQuest('q-zip-master');
  return created;
}

export function resetCustomWallpaper(): void {
  useRegistry.getState().setRegValue(SIM_REG_PATH, 'CustomWallpaper', {
    type: 'REG_SZ',
    data: '',
  });
}

export function openImageViewer(nodeId: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(VFS_IMAGE_VIEWER_EVENT, { detail: { nodeId } }));
}

export function resetVfs(): void {
  const fresh = seedVFS(Date.now());
  const extras = makeSeedAdditions(Date.now());
  const combined = { ...fresh, ...extras };
  useVFS.setState({ nodes: combined });
  mirrorToStorage(combined);
}

export interface VfsContextValue {
  nodes: Record<string, VFSNode>;
  totalUsedBytes: number;
  maxTotalBytes: number;
  listDir: typeof listDir;
  getNode: typeof getNode;
  getVfsPath: typeof getVfsPath;
  readFile: typeof readFile;
  writeFile: typeof writeFile;
  createFolder: typeof createFolder;
  createFile: typeof createFile;
  renameNode: typeof renameNode;
  copyNodes: typeof copyNodes;
  moveNodes: typeof moveNodes;
  deleteToRecycleBin: typeof deleteToRecycleBin;
  restoreFromRecycleBin: typeof restoreFromRecycleBin;
  permanentlyDelete: typeof permanentlyDelete;
  emptyRecycleBin: typeof emptyRecycleBin;
  setHidden: typeof setHidden;
  searchVfs: typeof searchVfs;
  importRealFiles: typeof importRealFiles;
  exportNodeToRealPc: typeof exportNodeToRealPc;
  setCustomWallpaperDataUrl: typeof setCustomWallpaperDataUrl;
  resetCustomWallpaper: typeof resetCustomWallpaper;
  openImageViewer: typeof openImageViewer;
  resetVfs: typeof resetVfs;
}

const VfsContext = createContext<VfsContextValue | null>(null);

export const VfsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const nodes = useVFS((s) => s.nodes);
  useEffect(() => {
    ensurePhase5B1Seeds();
  }, []);

  useEffect(() => {
    mirrorToStorage(nodes);
  }, [nodes]);

  const totalUsedBytes = useMemo(() => getTotalUsedBytes(nodes), [nodes]);

  const value = useMemo<VfsContextValue>(
    () => ({
      nodes,
      totalUsedBytes,
      maxTotalBytes: MAX_TOTAL_VFS_BYTES,
      listDir,
      getNode,
      getVfsPath,
      readFile,
      writeFile,
      createFolder,
      createFile,
      renameNode,
      copyNodes,
      moveNodes,
      deleteToRecycleBin,
      restoreFromRecycleBin,
      permanentlyDelete,
      emptyRecycleBin,
      setHidden,
      searchVfs,
      importRealFiles,
      exportNodeToRealPc,
      setCustomWallpaperDataUrl,
      resetCustomWallpaper,
      openImageViewer,
      resetVfs,
    }),
    [nodes, totalUsedBytes],
  );

  return React.createElement(VfsContext.Provider, { value }, children);
};

export function useVfs(): VfsContextValue {
  const ctx = useContext(VfsContext);
  const [fallbackNodes, setFallbackNodes] = useState<Record<string, VFSNode>>(() => {
    ensurePhase5B1Seeds();
    return useVFS.getState().nodes;
  });

  useEffect(() => {
    if (ctx) return;
    return useVFS.subscribe((s) => setFallbackNodes(s.nodes));
  }, [ctx]);

  if (ctx) return ctx;
  return {
    nodes: fallbackNodes,
    totalUsedBytes: getTotalUsedBytes(fallbackNodes),
    maxTotalBytes: MAX_TOTAL_VFS_BYTES,
    listDir,
    getNode,
    getVfsPath,
    readFile,
    writeFile,
    createFolder,
    createFile,
    renameNode,
    copyNodes,
    moveNodes,
    deleteToRecycleBin,
    restoreFromRecycleBin,
    permanentlyDelete,
    emptyRecycleBin,
    setHidden,
    searchVfs,
    importRealFiles,
    exportNodeToRealPc,
    setCustomWallpaperDataUrl,
    resetCustomWallpaper,
    openImageViewer,
    resetVfs,
  };
}

const OPEN_WITH_KEY = 'win_sim_openwith_v1';

export function getDefaultAppForExt(ext: string): string | null {
  const clean = ext.toLowerCase().replace(/^\./, '');
  if (!clean) return null;
  try {
    const raw = localStorage.getItem(OPEN_WITH_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[clean] ?? null;
  } catch {
    return null;
  }
}

export function setDefaultAppForExt(ext: string, appId: string): void {
  const clean = ext.toLowerCase().replace(/^\./, '');
  if (!clean) return;
  try {
    const raw = localStorage.getItem(OPEN_WITH_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[clean] = appId;
    localStorage.setItem(OPEN_WITH_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export function setReadOnly(id: string, readOnly: boolean): void {
  const cur = useVFS.getState().nodes;
  const node = cur[id];
  if (!node) return;
  const next = {
    ...cur,
    [id]: { ...node, props: { ...node.props, readOnly }, modifiedAt: Date.now() },
  };
  useVFS.setState({ nodes: next });
  mirrorToStorage(next);
}

export function setNodeAttributes(
  id: string,
  attrs: { readOnly?: boolean; hidden?: boolean },
): void {
  const cur = useVFS.getState().nodes;
  const node = cur[id];
  if (!node) return;
  const nextProps = { ...node.props };
  if (attrs.readOnly !== undefined) nextProps.readOnly = attrs.readOnly;
  if (attrs.hidden !== undefined) nextProps.hiddenSystem = attrs.hidden;
  const next = {
    ...cur,
    [id]: { ...node, props: nextProps, modifiedAt: Date.now() },
  };
  useVFS.setState({ nodes: next });
  mirrorToStorage(next);
}

export function getRecursiveStats(id: string): { files: number; folders: number; totalBytes: number } {
  const nodes = useVFS.getState().nodes;
  const root = nodes[id];
  if (!root) return { files: 0, folders: 0, totalBytes: 0 };
  if (root.kind === 'file') {
    return { files: 1, folders: 0, totalBytes: root.content?.length ?? 0 };
  }
  let files = 0;
  let folders = 0;
  let totalBytes = 0;
  const walk = (parentId: string) => {
    for (const child of Object.values(nodes)) {
      if (child.parentId !== parentId) continue;
      if (child.kind === 'file') {
        files += 1;
        totalBytes += child.content?.length ?? 0;
      } else if (child.kind === 'folder') {
        folders += 1;
        walk(child.id);
      }
    }
  };
  walk(id);
  return { files, folders, totalBytes };
}

export function rotateImageNode(id: string, degrees: 90 | -90): Promise<boolean> {
  return new Promise((resolve) => {
    const node = useVFS.getState().nodes[id];
    if (!node || !isImageNode(node) || node.parentId === VFS_IDS.rootD) {
      resolve(false);
      return;
    }
    const raw = node.content ?? '';
    const src = raw.startsWith('data:image/')
      ? raw
      : raw.trim().startsWith('<svg')
        ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}`
        : '';
    if (!src) {
      resolve(false);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalHeight || img.height || 640;
        canvas.height = img.naturalWidth || img.width || 480;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(false);
          return;
        }
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((degrees * Math.PI) / 180);
        ctx.drawImage(img, -((img.naturalWidth || img.width) / 2), -((img.naturalHeight || img.height) / 2));
        const nextUrl = canvas.toDataURL('image/png');
        writeFile(id, nextUrl);
        resolve(true);
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

/* ============================================================================
 * Phase 5B-4: Shared VFS Undo / Redo Command Stack (Ctrl+Z / Ctrl+Y)
 * Max 20 reversible operations: Create, Rename, Move, Delete-to-Recycle-Bin.
 * ============================================================================ */

export type VfsUndoEntry =
  | { kind: 'create'; nodeId: string; label: string }
  | { kind: 'rename'; nodeId: string; oldName: string; newName: string; label: string }
  | { kind: 'move'; moves: Array<{ id: string; oldParentId: string; newParentId: string }>; label: string }
  | { kind: 'delete'; nodeId: string; label: string };

const MAX_UNDO_STEPS = 20;
let undoStack: VfsUndoEntry[] = [];
let redoStack: VfsUndoEntry[] = [];
let internalReplaying = false;

export function recordVfsUndo(entry: VfsUndoEntry): void {
  if (internalReplaying) return;
  undoStack = [...undoStack.slice(-(MAX_UNDO_STEPS - 1)), entry];
  redoStack = [];
}

export function canUndoVfs(): boolean {
  return undoStack.length > 0;
}

export function canRedoVfs(): boolean {
  return redoStack.length > 0;
}

export function undoVfs(isFa = false): boolean {
  const entry = undoStack.pop();
  if (!entry) return false;
  internalReplaying = true;
  try {
    let summary = entry.label;
    if (entry.kind === 'create') {
      deleteToRecycleBin(entry.nodeId);
      summary = isFa ? `لغو ایجاد ${entry.label}` : `Undid: Create ${entry.label}`;
    } else if (entry.kind === 'delete') {
      restoreFromRecycleBin(entry.nodeId);
      summary = isFa ? `بازیابی ${entry.label}` : `Undid: Delete ${entry.label}`;
    } else if (entry.kind === 'rename') {
      renameNode(entry.nodeId, entry.oldName);
      summary = isFa ? `بازگردانی نام به ${entry.oldName}` : `Undid: Rename ${entry.newName} -> ${entry.oldName}`;
    } else if (entry.kind === 'move') {
      let next = useVFS.getState().nodes;
      for (const m of entry.moves) {
        const res = moveNode(next, m.id, m.oldParentId);
        if (!res.error) next = res.nodes;
      }
      useVFS.setState({ nodes: next });
      mirrorToStorage(next);
      summary = isFa ? `بازگردانی جابه‌جایی ${entry.label}` : `Undid: Move ${entry.label}`;
    }
    redoStack = [...redoStack.slice(-(MAX_UNDO_STEPS - 1)), entry];
    emitOsNotification({
      title: isFa ? 'بازگردانی (Undo)' : 'Undo',
      body: summary,
      appName: 'File Explorer',
      iconKind: 'system',
    });
    return true;
  } finally {
    internalReplaying = false;
  }
}

export function redoVfs(isFa = false): boolean {
  const entry = redoStack.pop();
  if (!entry) return false;
  internalReplaying = true;
  try {
    let summary = entry.label;
    if (entry.kind === 'create') {
      restoreFromRecycleBin(entry.nodeId);
      summary = isFa ? `انجام مجدد ایجاد ${entry.label}` : `Redid: Create ${entry.label}`;
    } else if (entry.kind === 'delete') {
      deleteToRecycleBin(entry.nodeId);
      summary = isFa ? `حذف مجدد ${entry.label}` : `Redid: Delete ${entry.label}`;
    } else if (entry.kind === 'rename') {
      renameNode(entry.nodeId, entry.newName);
      summary = isFa ? `تغییر نام مجدد به ${entry.newName}` : `Redid: Rename -> ${entry.newName}`;
    } else if (entry.kind === 'move') {
      let next = useVFS.getState().nodes;
      for (const m of entry.moves) {
        const res = moveNode(next, m.id, m.newParentId);
        if (!res.error) next = res.nodes;
      }
      useVFS.setState({ nodes: next });
      mirrorToStorage(next);
      summary = isFa ? `جابه‌جایی مجدد ${entry.label}` : `Redid: Move ${entry.label}`;
    }
    undoStack = [...undoStack.slice(-(MAX_UNDO_STEPS - 1)), entry];
    emitOsNotification({
      title: isFa ? 'انجام مجدد (Redo)' : 'Redo',
      body: summary,
      appName: 'File Explorer',
      iconKind: 'system',
    });
    return true;
  } finally {
    internalReplaying = false;
  }
}

/* ============================================================================
 * Phase 5F-2A: Live Burned CD-R Mounting onto Drive D: (`Shared VFS`)
 * ============================================================================ */

export interface BurnedCdImage {
  label: string;
  mode: 'audio' | 'data';
  burnedAt: number;
  files: VFSNode[];
}

const BURNED_CD_STORAGE_KEY = 'wes.burnedCd.v1';

let cachedBurnedCd: BurnedCdImage | null | undefined;
const burnedCdListeners = new Set<() => void>();

function readBurnedCd(): BurnedCdImage | null {
  if (cachedBurnedCd !== undefined) return cachedBurnedCd;
  try {
    const raw = sessionStorage.getItem(BURNED_CD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BurnedCdImage;
      if (parsed && typeof parsed.label === 'string' && Array.isArray(parsed.files)) {
        cachedBurnedCd = parsed;
        return cachedBurnedCd;
      }
    }
  } catch {
    /* ignore storage error */
  }
  cachedBurnedCd = null;
  return null;
}

function notifyBurnedCd(): void {
  burnedCdListeners.forEach((cb) => cb());
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VFS_CHANGE_EVENT));
  }
}

export function getBurnedCd(): BurnedCdImage | null {
  return readBurnedCd();
}

export function useBurnedCd(): BurnedCdImage | null {
  const [cd, setCd] = useState<BurnedCdImage | null>(() => readBurnedCd());
  useEffect(() => {
    const sync = () => setCd(readBurnedCd());
    burnedCdListeners.add(sync);
    window.addEventListener(VFS_CHANGE_EVENT, sync);
    return () => {
      burnedCdListeners.delete(sync);
      window.removeEventListener(VFS_CHANGE_EVENT, sync);
    };
  }, []);
  return cd;
}

export function mountBurnedCdToDriveD(
  label: string,
  entries: Array<{ name: string; content: string; fileType?: VFSFileType; sizeBytes?: number }>,
  mode: 'audio' | 'data',
): VFSNode[] {
  const now = Date.now();
  const safeLabel =
    label.trim().toUpperCase().replace(/[^A-Z0-9_ -]/g, '').slice(0, 16) || 'CD_DISC_99';
  const files: VFSNode[] = entries.map((e, i) => ({
    id: `cd-burned-${now}-${i}`,
    name: e.name,
    kind: 'file',
    fileType: e.fileType ?? 'text',
    parentId: VFS_IDS.rootD,
    content: e.content,
    size: e.sizeBytes ?? Math.max(128, e.content.length),
    createdAt: now,
    modifiedAt: now,
    props: { burnedCd: true, mode, discLabel: safeLabel },
  }));

  const img: BurnedCdImage = { label: safeLabel, mode, burnedAt: now, files };
  cachedBurnedCd = img;
  try {
    sessionStorage.setItem(BURNED_CD_STORAGE_KEY, JSON.stringify(img));
  } catch {
    /* ignore quota errors */
  }

  // Mirror burned nodes into useVFS so Winamp, WMP, Notepad & Explorer open them seamlessly
  const curNodes = useVFS.getState().nodes;
  const nextNodes: Record<string, VFSNode> = {};
  for (const [k, v] of Object.entries(curNodes)) {
    if (!k.startsWith('cd-burned-')) nextNodes[k] = v;
  }
  for (const f of files) {
    nextNodes[f.id] = f;
  }
  useVFS.setState({ nodes: nextNodes });
  notifyBurnedCd();
  emitOsNotification({
    title: 'CD-R Mounted (F:)',
    body: `${safeLabel} (${files.length} item${files.length === 1 ? '' : 's'}) ready in Optical Drive F:.`,
    appName: 'CD Burning ROM',
    iconKind: 'system',
  });
  return files;
}

export const mountBurnedCdToOptical = mountBurnedCdToDriveD;

export function restoreDefaultDriveD(): void {
  cachedBurnedCd = null;
  try {
    sessionStorage.removeItem(BURNED_CD_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  const curNodes = useVFS.getState().nodes;
  const nextNodes: Record<string, VFSNode> = {};
  for (const [k, v] of Object.entries(curNodes)) {
    if (!k.startsWith('cd-burned-')) nextNodes[k] = v;
  }
  useVFS.setState({ nodes: nextNodes });
  notifyBurnedCd();
}

export function getEffectiveDriveD(
  era: EraId,
): { drive: VFSNode; children: VFSNode[]; isBurned: boolean } {
  const letter = era === '3.1' ? 'E' : 'F';
  const burned = readBurnedCd();
  if (burned && burned.files.length > 0) {
    return {
      isBurned: true,
      drive: {
        id: VFS_IDS.rootD,
        name: `${burned.label} (${letter}:)`,
        kind: 'drive',
        parentId: null,
        createdAt: burned.burnedAt,
        modifiedAt: burned.burnedAt,
        systemFolder: true,
        props: { burnedCd: true, mode: burned.mode, label: burned.label },
      },
      children: burned.files,
    };
  }
  const base = getKernelDriveD(era);
  const patchedName = base.drive.name.replace(/\(D:\)\s*$/i, `(${letter}:)`);
  const extraChildren: VFSNode[] =
    era === '95' || era === 'xp'
      ? [
          {
            id: 'opt-funstuff-hover',
            name: 'HOVER.EXE',
            kind: 'file',
            fileType: 'exe',
            parentId: VFS_IDS.rootD,
            createdAt: 809222400000,
            modifiedAt: 809222400000,
            props: { launchHover: true, pathHint: `${letter}:\\FUNSTUFF\\HOVER.EXE`, sizeBytes: 642_048 },
          },
        ]
      : [];
  return {
    drive: { ...base.drive, name: patchedName },
    children: [...base.children, ...extraChildren],
    isBurned: false,
  };
}

export const getEffectiveOpticalDrive = getEffectiveDriveD;
