/**
 * Phase 5G-2B: Single Source of Truth for 9-Era Multi-Partition Storage Specs
 * - Win 1.0: strictly A: Floppy + C: (20 MB)
 * - Win 3.1: A: Floppy + C: (80 MB) + D: Work & Games (40 MB) + E: WIN31_CD
 * - Win 95:  A: Floppy + C: (2 GB) + D: Games & Archive (2 GB) + E: Music & Media (1 GB) + F: WIN95_CD
 * - Win 98 SE .. Win 11: C:, D:, E: Hard Disks + F: Optical/Burned CD + G: Removable USB
 */
import type { EraId } from '../../kernel/types';

export interface EraStorageSpec {
  era: EraId;
  fileSystem: 'FAT12' | 'FAT16' | 'FAT32' | 'NTFS';
  cTotalGb: number;
  cTotalMb: number;
  cUsedPct: number;
  cTotalLabel: string;
  cUsedLabel: string;
  cFreeLabel: string;
  cSummaryLabel: string;
  cDriveTitle: string;
  hasHardDiskD: boolean;
  dDriveTitle: string;
  dTotalLabel: string;
  dUsedLabel: string;
  dFreeLabel: string;
  dSummaryLabel: string;
  dUsedPct: number;
  hasHardDiskE: boolean;
  eDriveTitle: string;
  eTotalLabel: string;
  eUsedLabel: string;
  eFreeLabel: string;
  eSummaryLabel: string;
  eUsedPct: number;
  hasFloppyA: boolean;
  floppyLabel: string;
  hasOpticalD: boolean;
  opticalLetter: 'E' | 'F';
  opticalLabel: string;
  opticalSizeLabel: string;
  opticalUsedPct: number;
  hasUsbE: boolean;
  usbLetter: 'G';
  usbLabel: string;
  usbSizeLabel: string;
  usbUsedPct: number;
}

const ERA_DISK_CONFIG: Record<
  EraId,
  {
    fs: 'FAT12' | 'FAT16' | 'FAT32' | 'NTFS';
    totalMb: number;
    dMb: number;
    dPct: number;
    dName: string;
    eMb: number;
    ePct: number;
    eName: string;
    opticalLetter: 'E' | 'F';
    opticalName: string;
    opticalSize: string;
    opticalUsedPct: number;
    usbSize: string;
    usbUsedPct: number;
  }
> = {
  '1.0': { fs: 'FAT12', totalMb: 20, dMb: 0, dPct: 0, dName: '', eMb: 0, ePct: 0, eName: '', opticalLetter: 'F', opticalName: '', opticalSize: '', opticalUsedPct: 0, usbSize: '', usbUsedPct: 0 },
  '3.1': { fs: 'FAT16', totalMb: 80, dMb: 40, dPct: 48, dName: 'Work & Games (D:)', eMb: 0, ePct: 0, eName: '', opticalLetter: 'E', opticalName: 'WIN31_CD (E:)', opticalSize: '580 MB / 650 MB', opticalUsedPct: 89, usbSize: '', usbUsedPct: 0 },
  '95': { fs: 'FAT32', totalMb: 2048, dMb: 2048, dPct: 38, dName: 'Games & Archive (D:)', eMb: 1024, ePct: 54, eName: 'Music & Media (E:)', opticalLetter: 'F', opticalName: 'WIN98_CD (F:)', opticalSize: '620 MB / 650 MB', opticalUsedPct: 95, usbSize: '128 MB', usbUsedPct: 34 },
  xp: { fs: 'NTFS', totalMb: 40 * 1024, dMb: 40 * 1024, dPct: 46, dName: 'Games & Archive (D:)', eMb: 20 * 1024, ePct: 62, eName: 'Media & Mixtapes (E:)', opticalLetter: 'F', opticalName: 'WINXP_CD (F:)', opticalSize: '584 MB / 650 MB', opticalUsedPct: 90, usbSize: '512 MB', usbUsedPct: 28 },
  vista: { fs: 'NTFS', totalMb: 80 * 1024, dMb: 80 * 1024, dPct: 41, dName: 'Aero & Games (D:)', eMb: 60 * 1024, ePct: 58, eName: 'Media Vault (E:)', opticalLetter: 'F', opticalName: 'VISTA_DVD (F:)', opticalSize: '3.2 GB / 4.7 GB', opticalUsedPct: 68, usbSize: '4 GB', usbUsedPct: 41 },
  '7': { fs: 'NTFS', totalMb: 120 * 1024, dMb: 120 * 1024, dPct: 39, dName: 'Aero & Games (D:)', eMb: 100 * 1024, ePct: 52, eName: 'Media Vault (E:)', opticalLetter: 'F', opticalName: 'WIN7_DVD (F:)', opticalSize: '3.6 GB / 4.7 GB', opticalUsedPct: 76, usbSize: '16 GB', usbUsedPct: 32 },
  '8': { fs: 'NTFS', totalMb: 128 * 1024, dMb: 256 * 1024, dPct: 34, dName: 'Projects & Dev (D:)', eMb: 128 * 1024, ePct: 48, eName: 'Media Vault (E:)', opticalLetter: 'F', opticalName: 'WIN8_DVD (F:)', opticalSize: '3.8 GB / 4.7 GB', opticalUsedPct: 81, usbSize: '32 GB', usbUsedPct: 29 },
  '10': { fs: 'NTFS', totalMb: 256 * 1024, dMb: 512 * 1024, dPct: 31, dName: 'Projects & Dev (D:)', eMb: 256 * 1024, ePct: 45, eName: 'Media Vault (E:)', opticalLetter: 'F', opticalName: 'WIN10_ISO (F:)', opticalSize: '4.1 GB / 4.7 GB', opticalUsedPct: 87, usbSize: '64 GB', usbUsedPct: 24 },
  '11': { fs: 'NTFS', totalMb: 512 * 1024, dMb: 512 * 1024, dPct: 28, dName: 'Projects & Dev (D:)', eMb: 512 * 1024, ePct: 42, eName: 'Media Vault (E:)', opticalLetter: 'F', opticalName: 'Museum Disc (F:)', opticalSize: '4.4 GB / 4.7 GB', opticalUsedPct: 94, usbSize: '128 GB', usbUsedPct: 19 },
};

export function cleanDriveDisplayName(rawName: string, letter: 'C' | 'D' | 'E' | 'F' | 'G'): string {
  const rx = new RegExp(`(\\s*\\(${letter}:\\))+\\s*$`, 'i');
  const base = rawName.replace(rx, '').trim();
  return `${base || (letter === 'F' ? 'CD Drive' : letter === 'G' ? 'Museum USB' : 'Local Disk')} (${letter}:)`;
}

function formatCap(mb: number): string {
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return gb >= 100 ? `${Math.round(gb)} GB` : `${gb.toFixed(1)} GB`;
}

export function getEraStorageSpec(
  era: EraId,
  win9xEdition: '95' | '98',
  storageUsedGb256: number,
  usbInserted: boolean,
): EraStorageSpec {
  const cfg = ERA_DISK_CONFIG[era] ?? ERA_DISK_CONFIG['11'];
  const rawRatio = Math.max(0.08, Math.min(0.92, storageUsedGb256 / 256));
  const usedMb = Math.round(cfg.totalMb * rawRatio * 10) / 10;
  const freeMb = Math.max(0, Math.round((cfg.totalMb - usedMb) * 10) / 10);
  const usedPct = Math.round((usedMb / cfg.totalMb) * 100);

  const cTotalLabel = formatCap(cfg.totalMb);
  const cUsedLabel = formatCap(usedMb);
  const cFreeLabel = formatCap(freeMb);

  const dUsedMb = Math.round((cfg.dMb * cfg.dPct) / 100);
  const dFreeMb = Math.max(0, cfg.dMb - dUsedMb);
  const eUsedMb = Math.round((cfg.eMb * cfg.ePct) / 100);
  const eFreeMb = Math.max(0, cfg.eMb - eUsedMb);

  const opticalLabel =
    era === '95' && win9xEdition === '95'
      ? 'WIN95_CD (F:)'
      : cfg.opticalName;

  const hasFloppyA = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
  const hasHardDiskD = era !== '1.0';
  const hasHardDiskE = era !== '1.0' && era !== '3.1';
  const hasOpticalD = era !== '1.0';
  const hasUsbE =
    usbInserted &&
    (era === 'xp' ||
      era === 'vista' ||
      era === '7' ||
      era === '8' ||
      era === '10' ||
      era === '11' ||
      (era === '95' && win9xEdition === '98'));

  return {
    era,
    fileSystem: cfg.fs,
    cTotalGb: Math.round((cfg.totalMb / 1024) * 10) / 10,
    cTotalMb: cfg.totalMb,
    cUsedPct: usedPct,
    cTotalLabel,
    cUsedLabel,
    cFreeLabel,
    cSummaryLabel: `${cFreeLabel} free of ${cTotalLabel}`,
    cDriveTitle: era === '1.0' ? 'Hard Disk (C:)' : era === '11' || era === '10' ? 'Windows (C:)' : 'Local Disk (C:)',
    hasHardDiskD,
    dDriveTitle: era === '95' && win9xEdition === '98' ? 'Games & Archive (D:)' : cfg.dName,
    dTotalLabel: formatCap(cfg.dMb),
    dUsedLabel: formatCap(dUsedMb),
    dFreeLabel: formatCap(dFreeMb),
    dSummaryLabel: `${formatCap(dFreeMb)} free of ${formatCap(cfg.dMb)}`,
    dUsedPct: cfg.dPct,
    hasHardDiskE,
    eDriveTitle: era === '95' && win9xEdition === '98' ? 'Media & Mixtapes (E:)' : cfg.eName,
    eTotalLabel: formatCap(cfg.eMb),
    eUsedLabel: formatCap(eUsedMb),
    eFreeLabel: formatCap(eFreeMb),
    eSummaryLabel: `${formatCap(eFreeMb)} free of ${formatCap(cfg.eMb)}`,
    eUsedPct: cfg.ePct,
    hasFloppyA,
    floppyLabel: era === '1.0' ? '5¼ Floppy (A:)' : '3½ Floppy (A:)',
    hasOpticalD,
    opticalLetter: cfg.opticalLetter,
    opticalLabel: hasOpticalD ? opticalLabel : '',
    opticalSizeLabel: cfg.opticalSize,
    opticalUsedPct: cfg.opticalUsedPct,
    hasUsbE,
    usbLetter: 'G',
    usbLabel: 'Museum USB (G:)',
    usbSizeLabel: cfg.usbSize,
    usbUsedPct: cfg.usbUsedPct,
  };
}
