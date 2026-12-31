import { ERA_ORDER, EraId } from './types';

export type ShellKind = 'tiling' | 'progman' | 'taskbar' | 'metro';
export type ColorDepth = '16-color' | '256-color' | '32-bit';

export interface EraConfig {
  id: EraId;
  shortLabel: string;
  label: string;
  year: number;
  versionText: string;
  shellKind: ShellKind;
  overlap: boolean;
  snap: boolean;
  taskbar: {
    position: 'bottom';
    height: number;
  };
  titlebarHeight: number;
  folderAliases: {
    desktop: string;
    documents: string;
    pictures: string;
    recycle: string;
    computer: string;
  };
  newFolderName: string;
  desktopMenuLabel: string;
  dos83: boolean;
  designDNA: {
    shadow: string;
    blur: string;
    colorDepth: ColorDepth;
    typography: string;
    cornerRadius: string;
    notes: string;
  };
}

export const ERA_CONFIG: Record<EraId, EraConfig> = {
  '1.0': {
    id: '1.0',
    shortLabel: '1.0',
    label: 'Windows 1.0',
    year: 1985,
    versionText: 'Version 1.01 (MS-DOS Executive)',
    shellKind: 'tiling',
    overlap: false,
    snap: false,
    taskbar: { position: 'bottom', height: 64 },
    titlebarHeight: 22,
    folderAliases: {
      desktop: 'DESKTOP',
      documents: 'MYDOCS',
      pictures: 'PICTURES',
      recycle: 'RECYCLED',
      computer: 'DRIVES',
    },
    newFolderName: 'NEWFOLD',
    desktopMenuLabel: 'Properties',
    dos83: true,
    designDNA: {
      shadow: 'none (0px)',
      blur: 'none (0px)',
      colorDepth: '16-color',
      typography: 'Fixedsys / Courier New 12px',
      cornerRadius: '0px (Tiled Orthogonal)',
      notes: 'Non-overlapping dynamic tiling panes with bottom icon tray.',
    },
  },
  '3.1': {
    id: '3.1',
    shortLabel: '3.1',
    label: 'Windows 3.1',
    year: 1992,
    versionText: 'Version 3.10 (Enhanced Mode)',
    shellKind: 'progman',
    overlap: true,
    snap: false,
    taskbar: { position: 'bottom', height: 0 },
    titlebarHeight: 22,
    folderAliases: {
      desktop: 'DESKTOP',
      documents: 'MYDOCS',
      pictures: 'PICTURES',
      recycle: 'RECYCLED',
      computer: 'FILEMAN',
    },
    newFolderName: 'NEWFOLD',
    desktopMenuLabel: 'Properties',
    dos83: true,
    designDNA: {
      shadow: 'none (1px solid black borders)',
      blur: 'none (0px)',
      colorDepth: '16-color',
      typography: 'MS Sans Serif / Arial 11px',
      cornerRadius: '0px (Sharp MDI)',
      notes: 'Overlapping MDI windows with desktop-edge minimized icons.',
    },
  },
  '95': {
    id: '95',
    shortLabel: '95/98',
    label: 'Windows 95/98',
    year: 1995,
    versionText: 'Version 4.10.2222 A',
    shellKind: 'taskbar',
    overlap: true,
    snap: false,
    taskbar: { position: 'bottom', height: 28 },
    titlebarHeight: 22,
    folderAliases: {
      desktop: 'Desktop',
      documents: 'My Documents',
      pictures: 'My Pictures',
      recycle: 'Recycle Bin',
      computer: 'My Computer',
    },
    newFolderName: 'New Folder',
    desktopMenuLabel: 'Properties',
    dos83: false,
    designDNA: {
      shadow: '2px 3D double-bevel inset/outset',
      blur: 'none (0px)',
      colorDepth: '256-color',
      typography: 'MS Sans Serif / Tahoma 11px',
      cornerRadius: '0px (Chiseled Bevel)',
      notes: 'Double-bevel 3D hardware chrome and horizontal title gradient.',
    },
  },
  xp: {
    id: 'xp',
    shortLabel: 'XP',
    label: 'Windows XP',
    year: 2001,
    versionText: 'Version 5.1 (Build 2600.xpsp_sp3)',
    shellKind: 'taskbar',
    overlap: true,
    snap: false,
    taskbar: { position: 'bottom', height: 30 },
    titlebarHeight: 28,
    folderAliases: {
      desktop: 'Desktop',
      documents: 'My Documents',
      pictures: 'My Pictures',
      recycle: 'Recycle Bin',
      computer: 'My Computer',
    },
    newFolderName: 'New Folder',
    desktopMenuLabel: 'Properties',
    dos83: false,
    designDNA: {
      shadow: '2px 6px rgba(0,0,0,0.32)',
      blur: 'none (0px)',
      colorDepth: '32-bit',
      typography: 'Tahoma / Franklin Gothic 11px',
      cornerRadius: '8px 8px 0 0 (Luna Gloss)',
      notes: 'Tactile glossy gradients with 3px royal blue borders.',
    },
  },
  vista: {
    id: 'vista',
    shortLabel: 'Vista',
    label: 'Windows Vista',
    year: 2007,
    versionText: 'Version 6.0 (Build 6002: SP2)',
    shellKind: 'taskbar',
    overlap: true,
    snap: false,
    taskbar: { position: 'bottom', height: 40 },
    titlebarHeight: 28,
    folderAliases: {
      desktop: 'Users\\User\\Desktop',
      documents: 'Users\\User\\Documents',
      pictures: 'Users\\User\\Pictures',
      recycle: 'Recycle Bin',
      computer: 'Computer',
    },
    newFolderName: 'New folder',
    desktopMenuLabel: 'Personalize',
    dos83: false,
    designDNA: {
      shadow: '0 8px 28px rgba(0,0,0,0.55)',
      blur: '10px (Aero Translucent)',
      colorDepth: '32-bit',
      typography: 'Segoe UI 12px',
      cornerRadius: '6px (Glossy Glass)',
      notes: 'Obsidian glass borders with inner specular rim highlight.',
    },
  },
  '7': {
    id: '7',
    shortLabel: '7',
    label: 'Windows 7',
    year: 2009,
    versionText: 'Version 6.1 (Build 7601: SP1)',
    shellKind: 'taskbar',
    overlap: true,
    snap: true,
    taskbar: { position: 'bottom', height: 40 },
    titlebarHeight: 28,
    folderAliases: {
      desktop: 'Users\\User\\Desktop',
      documents: 'Users\\User\\Documents',
      pictures: 'Users\\User\\Pictures',
      recycle: 'Recycle Bin',
      computer: 'Computer',
    },
    newFolderName: 'New folder',
    desktopMenuLabel: 'Personalize',
    dos83: false,
    designDNA: {
      shadow: '0 8px 28px rgba(0,0,0,0.45)',
      blur: '14px saturate(140%)',
      colorDepth: '32-bit',
      typography: 'Segoe UI 12px',
      cornerRadius: '6px (Perfected Aero)',
      notes: 'Frosted glass refraction, Aero Snap edge zones, and Superbar.',
    },
  },
  '8': {
    id: '8',
    shortLabel: '8',
    label: 'Windows 8/8.1',
    year: 2012,
    versionText: 'Version 6.3 (Build 9600)',
    shellKind: 'metro',
    overlap: true,
    snap: true,
    taskbar: { position: 'bottom', height: 40 },
    titlebarHeight: 28,
    folderAliases: {
      desktop: 'Users\\User\\Desktop',
      documents: 'Users\\User\\Documents',
      pictures: 'Users\\User\\Pictures',
      recycle: 'Recycle Bin',
      computer: 'This PC',
    },
    newFolderName: 'New folder',
    desktopMenuLabel: 'Personalize',
    dos83: false,
    designDNA: {
      shadow: 'none (Flat Metro)',
      blur: 'none (0px)',
      colorDepth: '32-bit',
      typography: 'Segoe UI Light / Segoe UI 12px',
      cornerRadius: '0px (Pure Rectangular)',
      notes: 'Zero drop shadows, solid color blocks, crisp flat edges.',
    },
  },
  '10': {
    id: '10',
    shortLabel: '10',
    label: 'Windows 10',
    year: 2015,
    versionText: 'Version 22H2 (OS Build 19045)',
    shellKind: 'taskbar',
    overlap: true,
    snap: true,
    taskbar: { position: 'bottom', height: 40 },
    titlebarHeight: 30,
    folderAliases: {
      desktop: 'Users\\User\\Desktop',
      documents: 'Users\\User\\Documents',
      pictures: 'Users\\User\\Pictures',
      recycle: 'Recycle Bin',
      computer: 'This PC',
    },
    newFolderName: 'New folder',
    desktopMenuLabel: 'Personalize',
    dos83: false,
    designDNA: {
      shadow: '0 4px 18px rgba(0,0,0,0.22)',
      blur: '12px (Acrylic Taskbar)',
      colorDepth: '32-bit',
      typography: 'Segoe UI 12px',
      cornerRadius: '0px (1px Accent Border)',
      notes: 'Flat 1px accent borders transitioning from Metro to Fluent.',
    },
  },
  '11': {
    id: '11',
    shortLabel: '11',
    label: 'Windows 11',
    year: 2021,
    versionText: 'Version 24H2 (OS Build 26100)',
    shellKind: 'taskbar',
    overlap: true,
    snap: true,
    taskbar: { position: 'bottom', height: 48 },
    titlebarHeight: 32,
    folderAliases: {
      desktop: 'Users\\User\\Desktop',
      documents: 'Users\\User\\Documents',
      pictures: 'Users\\User\\Pictures',
      recycle: 'Recycle bin',
      computer: 'This PC',
    },
    newFolderName: 'New folder',
    desktopMenuLabel: 'Personalize',
    dos83: false,
    designDNA: {
      shadow: '0 8px 32px rgba(0,0,0,0.28)',
      blur: '24px (Mica / Acrylic)',
      colorDepth: '32-bit',
      typography: 'Segoe UI Variable / Segoe UI 13px',
      cornerRadius: '10px (Fluent Design 2)',
      notes: 'Layered Mica surfaces, soft elevation, centered floating dock.',
    },
  },
};

export function nextEra(era: EraId): EraId | null {
  const idx = ERA_ORDER.indexOf(era);
  if (idx === -1 || idx >= ERA_ORDER.length - 1) return null;
  return ERA_ORDER[idx + 1];
}

export function prevEra(era: EraId): EraId | null {
  const idx = ERA_ORDER.indexOf(era);
  if (idx <= 0) return null;
  return ERA_ORDER[idx - 1];
}
