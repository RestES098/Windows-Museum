/**
 * Phase 5B-4: Museum-Grade Era-Specific File & Emblemed Special-Folder Icon Engine
 * - 7 distinct historical visual generations mapped automatically from `EraId`:
 *   retro16 (1.0/3.1), classic9x (95/98), lunaXp (XP), aero (Vista/7),
 *   metro (8/8.1), fluent10 (10), fluent11 (11)
 * - 14+ unmistakable format-specific file SVGs (.txt, .md, .log, .ini/.cfg, .bat/.cmd,
 *   .exe/.com, images, audio, video, archives, html, json, csv, sys/dll)
 * - 9 emblemed special folders (desktop, documents, pictures, videos, music, downloads,
 *   windows, user, standard folder with peeking pages when populated)
 * - Zero Unicode emojis — 100% pure crisp inline SVGs.
 */
import React, { useId } from 'react';
import type { EraId, VFSNode } from '../kernel/types';

export type SpecialFolderKind =
  | 'desktop'
  | 'documents'
  | 'pictures'
  | 'videos'
  | 'music'
  | 'downloads'
  | 'windows'
  | 'user'
  | 'folder';

type IconGen = 'retro16' | 'classic9x' | 'lunaXp' | 'aero' | 'metro' | 'fluent10' | 'fluent11';

function getIconGen(era: EraId): IconGen {
  if (era === '1.0' || era === '3.1') return 'retro16';
  if (era === '95') return 'classic9x';
  if (era === 'xp') return 'lunaXp';
  if (era === 'vista' || era === '7') return 'aero';
  if (era === '8') return 'metro';
  if (era === '10') return 'fluent10';
  return 'fluent11';
}

function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx <= 0 || idx === name.length - 1) return '';
  return name.slice(idx + 1).toLowerCase();
}

export function detectSpecialFolderKind(
  nodeOrName?: Pick<VFSNode, 'id' | 'name'> | string | null,
): SpecialFolderKind {
  if (!nodeOrName) return 'folder';
  const id = typeof nodeOrName === 'string' ? '' : (nodeOrName.id ?? '').toLowerCase();
  const raw = typeof nodeOrName === 'string' ? nodeOrName : nodeOrName.name ?? '';
  const n = raw.toLowerCase().trim();

  if (id === 'desktop' || n === 'desktop' || n === 'دسکتاپ') return 'desktop';
  if (
    id === 'documents' ||
    n === 'documents' ||
    n === 'my documents' ||
    n === 'mydocs' ||
    n === 'اسناد'
  ) {
    return 'documents';
  }
  if (
    id === 'pictures' ||
    n === 'pictures' ||
    n === 'my pictures' ||
    n === 'photos' ||
    n === 'تصاویر'
  ) {
    return 'pictures';
  }
  if (
    id === 'videos' ||
    id === 'vfs-videos' ||
    n === 'videos' ||
    n === 'my videos' ||
    n === 'ویدیوها'
  ) {
    return 'videos';
  }
  if (
    id === 'music' ||
    id === 'vfs-music' ||
    n === 'music' ||
    n === 'my music' ||
    n === 'موسیقی'
  ) {
    return 'music';
  }
  if (
    id === 'downloads' ||
    id === 'vfs-downloads' ||
    n === 'downloads' ||
    n === 'دانلودها'
  ) {
    return 'downloads';
  }
  if (
    id === 'windows' ||
    id === 'vfs-windows' ||
    n === 'windows' ||
    n === 'system32' ||
    n === 'program files' ||
    n === 'dos'
  ) {
    return 'windows';
  }
  if (n === 'users' || n === 'user' || n === 'profile' || n === 'home') return 'user';
  return 'folder';
}

const WIN10_FOLDER_PALETTES: Record<SpecialFolderKind, { back: string; front: string; badge: string; stroke: string }> = {
  desktop: { back: '#0284C7', front: '#38BDF8', badge: '#0C4A6E', stroke: '#0369A1' },
  documents: { back: '#64748B', front: '#CBD5E1', badge: '#1E293B', stroke: '#475569' },
  downloads: { back: '#0369A1', front: '#3B82F6', badge: '#1D4ED8', stroke: '#1E40AF' },
  music: { back: '#BE185D', front: '#F472B6', badge: '#831843', stroke: '#9D174D' },
  pictures: { back: '#0284C7', front: '#7DD3FC', badge: '#0369A1', stroke: '#075985' },
  videos: { back: '#6D28D9', front: '#A78BFA', badge: '#4C1D95', stroke: '#5B21B6' },
  windows: { back: '#334155', front: '#94A3B8', badge: '#0284C7', stroke: '#1E293B' },
  user: { back: '#0F766E', front: '#5EEAD4', badge: '#115E59', stroke: '#0D9488' },
  folder: { back: '#D97706', front: '#FDE047', badge: '#92400E', stroke: '#B45309' },
};

const FolderEmblem: React.FC<{ kind: SpecialFolderKind; color: string; yOff?: number }> = ({
  kind,
  color,
  yOff = 0,
}) => {
  if (kind === 'folder') return null;
  const g = `translate(0 ${yOff})`;
  switch (kind) {
    case 'desktop':
      return (
        <g transform={g} fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="12" y="15" width="12" height="8" rx="1" />
          <path d="M15.5 26h5M18 23v3" />
        </g>
      );
    case 'documents':
      return (
        <g transform={g} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round">
          <path d="M13.5 14h6l3 3v9.5h-9z" />
          <path d="M15.5 19h5M15.5 22h5M15.5 24.5h3" />
        </g>
      );
    case 'pictures':
      return (
        <g transform={g} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="11.5" y="14.5" width="13" height="10.5" rx="1" />
          <circle cx="15" cy="18" r="1.2" fill={color} stroke="none" />
          <path d="M12.5 23.5l3.3-3.2 2.4 2.2 2-1.8 3.3 2.8" />
        </g>
      );
    case 'videos':
      return (
        <g transform={g} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round">
          <rect x="11.5" y="14.5" width="13" height="10.5" rx="1" />
          <path d="M14 14.5v10.5M22 14.5v10.5" strokeWidth="1.2" />
          <polygon points="16.5,17.2 20.6,19.8 16.5,22.4" fill={color} stroke="none" />
        </g>
      );
    case 'music':
      return (
        <g transform={g} fill={color}>
          <path d="M16 14.5v8.2a2 2 0 1 1-1.4-1.9v-5.2l7-1.6v7.4a2 2 0 1 1-1.4-1.9v-4.2l-4.2 1z" />
        </g>
      );
    case 'downloads':
      return (
        <g transform={g} fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 14v8.8" />
          <path d="M14.2 19.6L18 23.5l3.8-3.9" />
          <path d="M13 26h10" strokeWidth="1.7" />
        </g>
      );
    case 'windows':
      return (
        <g transform={g} fill={color}>
          <rect x="13" y="15" width="4.4" height="4.4" rx="0.5" />
          <rect x="18.6" y="15" width="4.4" height="4.4" rx="0.5" />
          <rect x="13" y="20.6" width="4.4" height="4.4" rx="0.5" />
          <rect x="18.6" y="20.6" width="4.4" height="4.4" rx="0.5" />
        </g>
      );
    case 'user':
      return (
        <g transform={g} fill={color}>
          <circle cx="18" cy="17.2" r="2.9" />
          <path d="M12.6 25.4c.5-3 2.5-4.4 5.4-4.4s4.9 1.4 5.4 4.4z" />
        </g>
      );
  }
};

export interface EraSpecialFolderIconProps {
  era: EraId;
  folderKind?: SpecialFolderKind;
  folderName?: string;
  populated?: boolean;
  size?: number;
  className?: string;
}

export const EraSpecialFolderIcon: React.FC<EraSpecialFolderIconProps> = ({
  era,
  folderKind,
  folderName,
  populated = false,
  size = 36,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const kind = folderKind ?? detectSpecialFolderKind(folderName);
  const gen = getIconGen(era);

  if (gen === 'retro16') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={`shrink-0 ${className}`} aria-hidden="true">
        <path d="M3 8h10l3 3h17v19H3z" fill="#FFFF55" stroke="#000000" strokeWidth="2" />
        {populated && <rect x="7" y="13" width="22" height="4" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />}
        <rect x="3" y="13" width="30" height="17" fill="#FFFF00" stroke="#000000" strokeWidth="2" />
        <FolderEmblem kind={kind} color="#000080" yOff={1} />
      </svg>
    );
  }

  if (gen === 'classic9x') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={`shrink-0 ${className}`} aria-hidden="true">
        <path d="M3 9h9.5l2.5 3h17.5v18H3z" fill="#E6C96E" stroke="#404040" strokeWidth="1.2" />
        {populated && (
          <>
            <rect x="7" y="11" width="18" height="10" fill="#FFFFFF" stroke="#808080" strokeWidth="0.9" />
            <line x1="9" y1="14" x2="22" y2="14" stroke="#94A3B8" strokeWidth="1" />
          </>
        )}
        <path d="M3 13h29.5v17H3z" fill="#FFFFA8" stroke="#404040" strokeWidth="1.2" />
        <path d="M4 14h27.5" stroke="#FFFFFF" strokeWidth="1.2" />
        <path d="M4 29h27.5" stroke="#A68B38" strokeWidth="1" />
        <FolderEmblem kind={kind} color="#333333" yOff={1} />
      </svg>
    );
  }

  if (gen === 'lunaXp') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={`shrink-0 ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={`xpfb-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE57F" />
            <stop offset="100%" stopColor="#D69412" />
          </linearGradient>
          <linearGradient id={`xpff-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF0A6" />
            <stop offset="45%" stopColor="#F8C846" />
            <stop offset="100%" stopColor="#DF9B1A" />
          </linearGradient>
        </defs>
        <path d="M3 8.5h10l2.8 3.2h16.7V30H3z" fill={`url(#xpfb-${uid})`} stroke="#9E6A0C" strokeWidth="1" />
        {populated && (
          <path d="M7 10h19l2 2.5V22H7z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="0.9" transform="rotate(-3 17 16)" />
        )}
        <path d="M2.5 13.5h30.5L31.5 30H4z" fill={`url(#xpff-${uid})`} stroke="#9E6A0C" strokeWidth="1.1" />
        <path d="M4 15h27.5" stroke="rgba(255,255,255,0.8)" strokeWidth="1.1" />
        <FolderEmblem kind={kind} color="#6E3B00" yOff={2} />
      </svg>
    );
  }

  if (gen === 'aero') {
    const tint = kind === 'pictures' ? '#0EA5E9' : kind === 'music' ? '#EC4899' : kind === 'videos' ? '#7C3AED' : '#92400E';
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={`shrink-0 ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={`afb-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FCE085" />
            <stop offset="100%" stopColor="#DCA225" />
          </linearGradient>
          <linearGradient id={`aff-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF4B8" stopOpacity="0.96" />
            <stop offset="55%" stopColor="#F5C344" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#E1A019" stopOpacity="0.97" />
          </linearGradient>
        </defs>
        <path d="M4 8h9.5l2.5 3h16v18H4z" fill={`url(#afb-${uid})`} stroke="#B47B15" strokeWidth="1" />
        {/* Aero peeking preview sheet */}
        {(populated || kind !== 'folder') && (
          <g transform="rotate(-4 18 16)">
            <rect x="8.5" y="7.5" width="18" height="14" rx="1" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="0.9" />
            <rect x="10.5" y="10" width="14" height="2" fill={tint} opacity="0.65" />
            <rect x="10.5" y="13.5" width="10" height="1.6" fill="#CBD5E1" />
          </g>
        )}
        <path d="M2.5 14h31L31.5 30H4.5z" fill={`url(#aff-${uid})`} stroke="#B47B15" strokeWidth="1" />
        <path d="M4 15.2h27.8" stroke="rgba(255,255,255,0.88)" strokeWidth="1.2" />
        <path d="M6 15.2l11 13.5H4.8z" fill="rgba(255,255,255,0.22)" />
        <FolderEmblem kind={kind} color="#78350F" yOff={2} />
      </svg>
    );
  }

  if (gen === 'metro') {
    const pal = WIN10_FOLDER_PALETTES[kind];
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={`shrink-0 ${className}`} aria-hidden="true">
        <path d="M3 7h11l2.5 3H33v19H3z" fill={pal.back} />
        <rect x="3" y="12" width="30" height="17" fill={pal.front} />
        <FolderEmblem kind={kind} color={pal.badge} yOff={1} />
      </svg>
    );
  }

  if (gen === 'fluent10') {
    const pal = WIN10_FOLDER_PALETTES[kind];
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={`shrink-0 ${className}`} aria-hidden="true">
        <path d="M3 8h10.5l2.5 3H33v18.5H3z" fill={pal.back} stroke={pal.stroke} strokeWidth="0.6" />
        {populated && <rect x="6" y="10.5" width="24" height="5" fill="#FFFFFF" opacity="0.92" />}
        <rect x="3" y="12.5" width="30" height="17" fill={pal.front} stroke={pal.stroke} strokeWidth="0.6" />
        <line x1="3" y1="13" x2="33" y2="13" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
        <FolderEmblem kind={kind} color={pal.badge} yOff={1} />
      </svg>
    );
  }

  // Fluent 2 (Windows 11) soft-3D layered folders with colored badge accents
  const badgeColor =
    kind === 'desktop'
      ? '#0284C7'
      : kind === 'documents'
        ? '#475569'
        : kind === 'downloads'
          ? '#059669'
          : kind === 'music'
            ? '#DB2777'
            : kind === 'pictures'
              ? '#0284C7'
              : kind === 'videos'
                ? '#7C3AED'
                : kind === 'windows'
                  ? '#0369A1'
                  : kind === 'user'
                    ? '#0D9488'
                    : '#B45309';

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`f11b-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5B82E" />
          <stop offset="100%" stopColor="#CE850D" />
        </linearGradient>
        <linearGradient id={`f11f-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE680" />
          <stop offset="55%" stopColor="#FCD04B" />
          <stop offset="100%" stopColor="#F2AF1E" />
        </linearGradient>
      </defs>
      <path d="M3 10.5a3 3 0 0 1 3-3h7.2l2.8 3H30a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill={`url(#f11b-${uid})`} />
      {populated && <rect x="6" y="10" width="24" height="5" rx="1.5" fill="#FFFFFF" opacity="0.95" />}
      <rect x="3" y="12.5" width="30" height="17" rx="3" fill={`url(#f11f-${uid})`} />
      <path d="M5 13.5h26" stroke="rgba(255,255,255,0.68)" strokeWidth="1.2" strokeLinecap="round" />
      <FolderEmblem kind={kind} color={badgeColor} yOff={1.5} />
    </svg>
  );
};

export interface EraFileIconProps {
  era: EraId;
  node?: Pick<VFSNode, 'name' | 'fileType' | 'props' | 'content'> | null;
  fileName?: string;
  size?: number;
  className?: string;
}

export const EraFileIcon: React.FC<EraFileIconProps> = ({
  era,
  node,
  fileName,
  size = 34,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const name = (fileName ?? node?.name ?? 'file.txt').trim();
  const ext = getExt(name);
  const gen = getIconGen(era);
  const isHidden = Boolean(node?.props?.hiddenSystem || node?.props?.hidden);
  const isClassic = gen === 'retro16' || gen === 'classic9x';
  const stroke = gen === 'retro16' ? '#000000' : isClassic ? '#404040' : '#64748B';
  const foldColor = gen === 'fluent11' ? '#E2E8F0' : '#CBD5E1';
  const radius = gen === 'fluent11' ? 2.5 : gen === 'aero' || gen === 'lunaXp' ? 1.5 : 0;

  const isTxt = ext === 'txt' || (!ext && node?.fileType === 'text');
  const isMd = ext === 'md';
  const isLog = ext === 'log';
  const isIni = ext === 'ini' || ext === 'cfg';
  const isBat = ext === 'bat' || ext === 'cmd';
  const isExe = ext === 'exe' || ext === 'com' || node?.fileType === 'exe';
  const isImg =
    ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'bmp' || ext === 'svg' || ext === 'gif' || ext === 'webp' || node?.fileType === 'image';
  const isAudio = ext === 'mp3' || ext === 'wav' || ext === 'mid' || ext === 'ogg';
  const isVideo = ext === 'mp4' || ext === 'avi' || ext === 'wmv' || ext === 'mkv';
  const isZip = ext === 'zip' || ext === 'rar' || ext === '7z';
  const isHtml = ext === 'html' || ext === 'htm';
  const isJson = ext === 'json';
  const isCsv = ext === 'csv';
  const isSys = ext === 'sys' || ext === 'dll' || node?.fileType === 'system';
  const isReg = ext === 'reg';
  const isRtf = ext === 'rtf' || ext === 'wri';
  const isCrd = ext === 'crd';
  const isMswmm = ext === 'mswmm';

  const wrapCls = `shrink-0 ${isHidden ? 'opacity-55' : ''} ${className}`;

  // EXECUTABLE (.exe / .com)
  if (isExe) {
    if (gen === 'aero' || gen === 'fluent11' || gen === 'fluent10') {
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
          <defs>
            <linearGradient id={`ex-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={gen === 'fluent11' ? '#38BDF8' : '#60A5FA'} />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <rect x="4" y="5" width="28" height="26" rx={gen === 'fluent11' ? 4 : 2} fill="#F8FAFC" stroke="#1E3A8A" strokeWidth="1.2" />
          <rect x="4" y="5" width="28" height="7" rx={gen === 'fluent11' ? 3 : 1} fill={`url(#ex-${uid})`} />
          <circle cx="27.5" cy="8.5" r="1.3" fill="#FFFFFF" opacity="0.9" />
          <circle cx="23.5" cy="8.5" r="1.3" fill="#FFFFFF" opacity="0.65" />
          <rect x="9" y="15.5" width="7" height="7" rx="1" fill="#0EA5E9" />
          <rect x="17.5" y="15.5" width="9.5" height="2.6" rx="0.8" fill="#64748B" />
          <rect x="17.5" y="20" width="7" height="2.4" rx="0.8" fill="#94A3B8" />
          <rect x="9" y="25" width="18" height="2.3" rx="0.8" fill="#CBD5E1" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <rect x="4" y="6" width="28" height="24" fill={gen === 'retro16' ? '#FFFFFF' : '#DFDFDF'} stroke={stroke} strokeWidth={gen === 'retro16' ? 2 : 1.4} />
        <rect x="4" y="6" width="28" height="6.5" fill={gen === 'lunaXp' ? '#0054E3' : '#000080'} />
        <rect x="27" y="7.5" width="3.5" height="3.5" fill="#C0C0C0" stroke="#000000" strokeWidth="0.6" />
        <rect x="8.5" y="16" width="8" height="8" fill="#00AAAA" stroke="#000080" strokeWidth="1" />
        <line x1="19" y1="18" x2="27.5" y2="18" stroke="#404040" strokeWidth="1.6" />
        <line x1="19" y1="22" x2="25.5" y2="22" stroke="#808080" strokeWidth="1.6" />
      </svg>
    );
  }

  // BATCH SCRIPT (.bat / .cmd)
  if (isBat) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <rect x="4" y="6" width="28" height="24" rx={radius} fill="#0F172A" stroke={stroke} strokeWidth="1.3" />
        <rect x="4" y="6" width="28" height="6" rx={radius} fill={isClassic ? '#C0C0C0' : '#334155'} />
        <path d="M8.5 17l4.2 3.5-4.2 3.5" fill="none" stroke="#4ADE80" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="14.5" y1="24" x2="21.5" y2="24" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round" />
        {/* Twin tiny gear accents */}
        <circle cx="25.5" cy="18.5" r="3" fill="#FACC15" stroke="#854D0E" strokeWidth="0.9" />
        <circle cx="25.5" cy="18.5" r="1.1" fill="#0F172A" />
      </svg>
    );
  }

  // ARCHIVE (.zip / .rar / .7z)
  if (isZip) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <path d="M3 9h10l2.5 3H33v17H3z" fill={ext === 'rar' ? '#7C3AED' : '#F59E0B'} stroke={ext === 'rar' ? '#4C1D95' : '#92400E'} strokeWidth="1.2" />
        <rect x="14.5" y="12" width="5" height="17" fill={ext === 'rar' ? '#10B981' : '#FEF3C7'} stroke="#334155" strokeWidth="0.8" />
        {[13.5, 16.5, 19.5, 22.5, 25.5].map((y) => (
          <line key={y} x1="15" y1={y} x2="19" y2={y} stroke="#1E293B" strokeWidth="1.2" />
        ))}
        <rect x="15" y="17" width="4" height="5" rx="0.8" fill="#64748B" stroke="#0F172A" strokeWidth="0.6" />
      </svg>
    );
  }

  // IMAGE (.png / .jpg / .jpeg / .bmp / .svg)
  if (isImg) {
    const thumb =
      typeof node?.content === 'string' && node.content.startsWith('data:image/') ? node.content : null;
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <rect x="4" y="6" width="28" height="24" rx={radius} fill="#FFFFFF" stroke={stroke} strokeWidth="1.2" />
        <rect x="6.5" y="8.5" width="23" height="17.5" fill="#7DD3FC" />
        {thumb ? (
          <image href={thumb} x="6.5" y="8.5" width="23" height="17.5" preserveAspectRatio="xMidYMid slice" />
        ) : (
          <>
            <circle cx="12.5" cy="13.5" r="2.7" fill="#FACC15" />
            <path d="M6.5 26l6.8-7.2 4.8 5 3.6-3.6 7.8 5.8z" fill="#16A34A" />
            <path d="M13.3 18.8l3.2 3.4-2.1 1.4-2.8-2.9z" fill="#15803D" opacity="0.5" />
          </>
        )}
        <rect x="6.5" y="26.5" width="23" height="2" fill="#E2E8F0" />
      </svg>
    );
  }

  // VIDEO (.mp4 / .avi / .wmv)
  if (isVideo) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <rect x="4" y="6" width="28" height="24" rx={radius + 1} fill="#312E81" stroke="#1E1B4B" strokeWidth="1.2" />
        {[8, 14, 20, 26].map((y) => (
          <React.Fragment key={y}>
            <rect x="5.8" y={y} width="2.8" height="3" rx="0.4" fill="#E0E7FF" opacity="0.8" />
            <rect x="27.4" y={y} width="2.8" height="3" rx="0.4" fill="#E0E7FF" opacity="0.8" />
          </React.Fragment>
        ))}
        <circle cx="18" cy="18" r="6.8" fill="#8B5CF6" />
        <polygon points="16,14.5 22,18 16,21.5" fill="#FFFFFF" />
      </svg>
    );
  }

  // AUDIO (.mp3 / .wav / .mid)
  if (isAudio) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <circle cx="18" cy="18" r="13" fill={gen === 'lunaXp' ? '#0EA5E9' : '#EC4899'} stroke="#831843" strokeWidth="1.1" />
        <circle cx="18" cy="18" r="9.5" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
        <circle cx="18" cy="18" r="4" fill="#FFFFFF" />
        <path d="M18.5 10.5v9.8a2.6 2.6 0 1 1-1.6-2.4v-6.4l6.2-1.8v2.7l-4.6 1.3z" fill="#0F172A" />
      </svg>
    );
  }

  // CARDFILE (.crd)
  if (isCrd) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <rect x="4" y="7" width="28" height="22" rx="1.5" fill="#FFFFE1" stroke="#0F172A" strokeWidth="1.2" />
        <rect x="4" y="7" width="28" height="6" fill="#008080" stroke="#0F172A" strokeWidth="1" />
        <line x1="8" y1="18" x2="28" y2="18" stroke="#475569" strokeWidth="1.3" />
        <line x1="8" y1="22.5" x2="22" y2="22.5" stroke="#64748B" strokeWidth="1.3" />
      </svg>
    );
  }

  // MOVIE MAKER (.mswmm)
  if (isMswmm) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <rect x="4" y="6" width="28" height="24" rx="2" fill="#0B4BB5" stroke="#031B4E" strokeWidth="1.2" />
        <rect x="6.5" y="9" width="23" height="14" fill="#38BDF8" />
        <polygon points="15,12 22,16 15,20" fill="#FFFFFF" />
        <text x="18" y="28" textAnchor="middle" fill="#FFFFFF" fontSize="5" fontWeight="800" fontFamily="monospace">
          MOV
        </text>
      </svg>
    );
  }

  // REGISTRY (.reg) — blue registry cube sheet
  if (isReg) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <path d="M7 3.5h15L29 10.5v22H7z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M22 3.5v7h7" fill={foldColor} stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
        <rect x="7.6" y="4.1" width="14" height="3.2" fill="#0284C7" />
        <g transform="translate(11 13)">
          <rect x="0" y="6" width="5.5" height="5.5" fill="#0EA5E9" stroke="#0369A1" strokeWidth="0.9" />
          <rect x="7" y="6" width="5.5" height="5.5" fill="#2563EB" stroke="#1E3A8A" strokeWidth="0.9" />
          <rect x="7" y="-1" width="5.5" height="5.5" fill="#38BDF8" stroke="#0369A1" strokeWidth="0.9" />
          <rect x="0" y="-1" width="5" height="5" fill="#60A5FA" stroke="#1D4ED8" strokeWidth="0.8" transform="rotate(-12 2.5 1.5)" />
        </g>
        <text x="18" y="30.5" textAnchor="middle" fill="#0369A1" fontSize="5.2" fontWeight="800" fontFamily="monospace">
          REG
        </text>
      </svg>
    );
  }

  // WORDPAD / RICH TEXT (.rtf / .wri) — blue ribbon sheet
  if (isRtf) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
        <path d="M7 3.5h15L29 10.5v22H7z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M22 3.5v7h7" fill={foldColor} stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
        <rect x="7.6" y="4.1" width="14" height="3.6" fill="#1D4ED8" />
        <rect x="10.2" y="11.5" width="15.6" height="8.5" rx="1.2" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1" />
        <text x="18" y="18.2" textAnchor="middle" fill="#1E3A8A" fontSize="7.4" fontWeight="800" fontFamily="Georgia, serif">
          A
        </text>
        <g stroke="#3B82F6" strokeWidth="1.4" strokeLinecap="round">
          <line x1="10.5" y1="23.5" x2="25.5" y2="23.5" />
          <line x1="10.5" y1="27.2" x2="22" y2="27.2" />
        </g>
      </svg>
    );
  }

  // STANDARD DOCUMENT SHEET BASE (.txt, .md, .log, .ini, .html, .json, .csv, .sys)
  const accentHeader = isMd
    ? '#0284C7'
    : isLog
      ? '#D97706'
      : isIni
        ? '#475569'
        : isHtml
          ? '#0D9488'
          : isJson
            ? '#EA580C'
            : isCsv
              ? '#16A34A'
              : isSys
                ? '#334155'
                : '#38BDF8';

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className={wrapCls} aria-hidden="true">
      <path d={`M7 3.5h15L29 10.5v22H7z`} fill="#FFFFFF" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M22 3.5v7h7" fill={foldColor} stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
      {(isTxt || isMd || isLog || isHtml || isCsv) && (
        <rect x="7.6" y="4.1" width="14" height="3.2" fill={accentHeader} opacity={gen === 'retro16' ? 1 : 0.85} />
      )}

      {isTxt && (
        <g stroke="#64748B" strokeWidth="1.4" strokeLinecap="round">
          <line x1="11" y1="13.5" x2="25" y2="13.5" />
          <line x1="11" y1="18" x2="25" y2="18" />
          <line x1="11" y1="22.5" x2="25" y2="22.5" />
          <line x1="11" y1="27" x2="19.5" y2="27" />
        </g>
      )}

      {isMd && (
        <g>
          <rect x="9.5" y="15" width="17" height="12" rx="1.6" fill="#0284C7" />
          <text x="18" y="23.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="monospace">
            M↓
          </text>
        </g>
      )}

      {isLog && (
        <g>
          <circle cx="13" cy="17" r="3.2" fill="none" stroke="#D97706" strokeWidth="1.4" />
          <path d="M13 15.2v2l1.4.8" stroke="#D97706" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <line x1="18" y1="16" x2="25" y2="16" stroke="#94A3B8" strokeWidth="1.4" />
          <line x1="18" y1="19" x2="23.5" y2="19" stroke="#94A3B8" strokeWidth="1.4" />
          <rect x="9.5" y="23" width="17" height="6" rx="1" fill="#FEF3C7" stroke="#D97706" strokeWidth="0.7" />
          <text x="18" y="27.7" textAnchor="middle" fill="#92400E" fontSize="5.4" fontWeight="700" fontFamily="monospace">
            LOG
          </text>
        </g>
      )}

      {isIni && (
        <g>
          <line x1="10.5" y1="12" x2="22" y2="12" stroke="#94A3B8" strokeWidth="1.3" />
          <line x1="10.5" y1="15.5" x2="20" y2="15.5" stroke="#94A3B8" strokeWidth="1.3" />
          <circle cx="20.5" cy="24" r="5" fill="#64748B" stroke="#334155" strokeWidth="1" />
          <circle cx="20.5" cy="24" r="1.9" fill="#FFFFFF" />
          <path d="M20.5 17.8v1.5M20.5 28.7v1.5M14.3 24h1.5M25.2 24h1.5" stroke="#334155" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {isHtml && (
        <g>
          <circle cx="18" cy="20.5" r="7" fill="#CCFBF1" stroke="#0D9488" strokeWidth="1.2" />
          <ellipse cx="18" cy="20.5" rx="3" ry="7" fill="none" stroke="#0D9488" strokeWidth="1" />
          <line x1="11" y1="20.5" x2="25" y2="20.5" stroke="#0D9488" strokeWidth="1" />
        </g>
      )}

      {isJson && (
        <g>
          <rect x="9.5" y="14" width="17" height="14" rx="2" fill="#FFF7ED" stroke="#EA580C" strokeWidth="1" />
          <text x="18" y="24" textAnchor="middle" fill="#C2410C" fontSize="10.5" fontWeight="800" fontFamily="monospace">
            {'{}'}
          </text>
        </g>
      )}

      {isCsv && (
        <g fill="none" stroke="#16A34A" strokeWidth="1.2">
          <rect x="10" y="13.5" width="16" height="14" fill="#F0FDF4" />
          <line x1="10" y1="18" x2="26" y2="18" />
          <line x1="10" y1="22.5" x2="26" y2="22.5" />
          <line x1="15.3" y1="13.5" x2="15.3" y2="27.5" />
          <line x1="20.6" y1="13.5" x2="20.6" y2="27.5" />
        </g>
      )}

      {isSys && (
        <g>
          <rect x="11.5" y="15.5" width="13" height="11" rx="1.4" fill="#475569" stroke="#1E293B" strokeWidth="1" />
          <rect x="14.5" y="18.2" width="7" height="5.6" fill="#38BDF8" opacity="0.85" />
          <path d="M14.5 13v2.5M18 13v2.5M21.5 13v2.5M14.5 26.5V29M18 26.5V29M21.5 26.5V29" stroke="#334155" strokeWidth="1.3" />
        </g>
      )}

      {!isTxt && !isMd && !isLog && !isIni && !isHtml && !isJson && !isCsv && !isSys && (
        <g stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round">
          <line x1="11" y1="15" x2="24" y2="15" />
          <line x1="11" y1="20" x2="24" y2="20" />
          <line x1="11" y1="25" x2="18" y2="25" />
        </g>
      )}
    </svg>
  );
};
