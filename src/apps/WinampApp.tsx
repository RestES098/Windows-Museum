/**
 * Phase 5G-2A: Ground-Up Era-Morphing `Winamp` Masterpiece
 * - Compact authentic instrument proportions (never a giant flat full-width web box!)
 * - Auto-adapts across Windows eras while allowing 6 manual skin overrides:
 *   1.0 / 3.1 -> DOSAMP 0.8 (1997 ASCII/phosphor console)
 *   95 / 98   -> Winamp 2.91 Classic Base 3-deck beveled stack
 *   xp        -> Winamp 3.0 Freeform (MMD3 silver-blue chrome)
 *   vista / 7 -> Winamp 5.05 Modern Bento (unified dock + library sidebar + album art)
 *   8/10/11   -> Winamp 5.8 / WACUP Studio Dark (high-DPI waveform scrub + metadata bar)
 * - 6 live skins: Classic Base 2.91, Cobalt 2.0, Nucleo Emerald, Retro Amber 1.0,
 *   MMD3 Silver-Blue, Bento Obsidian
 * - Wired 100% live to Persistent IndexedDB `localMediaLibrary.ts` (ID3v1/v2, multi-file PC
 *   drag-and-drop, Shared VFS C:\Music, Burned Drive D: Audio CD, .M3U/.PLS import & export)
 * - `J` Jump-to-File modal, `Alt+3` ID3 Track Info & 5-star SVG rating modal,
 *   drag-to-reorder playlist rows, WindowShade, 2X DoubleSize, Sound Museum drawer
 * - Real 60fps FFT Canvas Visualizer (Spectrum + Peak Caps / Oscilloscope / Milkdrop-Lite)
 *   that pauses ONLY draw frames when minimized so audio plays seamlessly across all 9 eras!
 * - Zero Unicode emojis or dingbats — crisp inline SVGs only.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { emitOsNotification } from '../system/EraNotificationToast';
import {
  createPlaylist,
  deleteLocalMediaTrack,
  deletePlaylist,
  downloadPlaylistFile,
  exportPlaylistM3U,
  exportPlaylistPLS,
  ingestLocalMediaFiles,
  parsePlaylistFile,
  recordTrackPlay,
  savePlaylistToVfs,
  setTrackRating,
  useLocalMediaLibrary,
  type UnifiedMediaTrack,
} from '../system/localMediaLibrary';
import {
  EQ_BAND_LABELS,
  EQ_PRESETS,
  clearMediaSession,
  createMediaDspChain,
  formatTimeMMSS,
  publishMediaSession,
  registerRuntimeMedia,
  resolveVfsMediaSource,
  type EqPresetId,
  type MediaDspChain,
} from '../system/mediaDspEngine';
import { getNode as vfsGetNode } from '../system/vfsStore';

type WinampSkinId = 'classic' | 'cobalt' | 'emerald' | 'amber' | 'mmd3' | 'bento';
type WinampGen = 'dosamp' | 'classic291' | 'mmd3' | 'bento505' | 'wacup58';
type VizMode = 'spectrum' | 'scope' | 'milkdrop' | 'off';
type LibFilter = 'all' | 'local' | 'vfs' | 'cd' | 'builtin';

interface SkinTheme {
  label: string;
  frame: string;
  frameLight: string;
  frameDark: string;
  titleBg: string;
  titleText: string;
  inner: string;
  accent: string;
  led: string;
  border: string;
  btnBg: string;
  btnText: string;
  text: string;
  mutedText: string;
  rowActiveBg: string;
}

const SKIN_THEMES: Record<WinampSkinId, SkinTheme> = {
  classic: {
    label: 'Classic Base 2.91',
    frame: 'linear-gradient(180deg, #3A3F52 0%, #242836 52%, #191B26 100%)',
    frameLight: '#5C627C',
    frameDark: '#0D0E14',
    titleBg: 'linear-gradient(90deg, #161A28 0%, #3E455C 50%, #161A28 100%)',
    titleText: '#E2E8F0',
    inner: '#050905',
    accent: '#F59E0B',
    led: '#39FF14',
    border: '#606680',
    btnBg: 'linear-gradient(180deg, #C7CCD8 0%, #8E95A8 100%)',
    btnText: '#111827',
    text: '#E5E7EB',
    mutedText: '#94A3B8',
    rowActiveBg: '#0000AA',
  },
  cobalt: {
    label: 'Cobalt 2.0',
    frame: 'linear-gradient(180deg, #1E3A8A 0%, #172554 55%, #0B122A 100%)',
    frameLight: '#3B82F6',
    frameDark: '#060A18',
    titleBg: 'linear-gradient(90deg, #0F172A 0%, #2563EB 50%, #0F172A 100%)',
    titleText: '#E0F2FE',
    inner: '#030816',
    accent: '#38BDF8',
    led: '#67E8F9',
    border: '#3B82F6',
    btnBg: 'linear-gradient(180deg, #BFDBFE 0%, #60A5FA 100%)',
    btnText: '#0F172A',
    text: '#E0F2FE',
    mutedText: '#93C5FD',
    rowActiveBg: '#0284C7',
  },
  emerald: {
    label: 'Nucleo Emerald',
    frame: 'linear-gradient(180deg, #0F2B1D 0%, #081810 55%, #040B07 100%)',
    frameLight: '#22C55E',
    frameDark: '#020604',
    titleBg: 'linear-gradient(90deg, #04120A 0%, #166534 50%, #04120A 100%)',
    titleText: '#DCFCE7',
    inner: '#010803',
    accent: '#34D399',
    led: '#4ADE80',
    border: '#16A34A',
    btnBg: 'linear-gradient(180deg, #BBF7D0 0%, #4ADE80 100%)',
    btnText: '#052E16',
    text: '#DCFCE7',
    mutedText: '#86EFAC',
    rowActiveBg: '#15803D',
  },
  amber: {
    label: 'Retro Amber 1.0',
    frame: 'linear-gradient(180deg, #241908 0%, #160F04 60%, #0D0802 100%)',
    frameLight: '#D97706',
    frameDark: '#050300',
    titleBg: 'linear-gradient(90deg, #1A1002 0%, #92400E 50%, #1A1002 100%)',
    titleText: '#FEF3C7',
    inner: '#090500',
    accent: '#FBBF24',
    led: '#F59E0B',
    border: '#B45309',
    btnBg: 'linear-gradient(180deg, #FDE68A 0%, #D97706 100%)',
    btnText: '#1C0D02',
    text: '#FEF3C7',
    mutedText: '#FCD34D',
    rowActiveBg: '#B45309',
  },
  mmd3: {
    label: 'MMD3 Silver-Blue',
    frame: 'linear-gradient(180deg, #DCE3EC 0%, #A9B6C8 46%, #74849B 100%)',
    frameLight: '#FFFFFF',
    frameDark: '#334155',
    titleBg: 'linear-gradient(90deg, #1E3A8A 0%, #3B82F6 50%, #1E3A8A 100%)',
    titleText: '#FFFFFF',
    inner: '#071426',
    accent: '#0284C7',
    led: '#38BDF8',
    border: '#64748B',
    btnBg: 'linear-gradient(180deg, #F8FAFC 0%, #CBD5E1 100%)',
    btnText: '#0F172A',
    text: '#0F172A',
    mutedText: '#334155',
    rowActiveBg: '#2563EB',
  },
  bento: {
    label: 'Bento Obsidian',
    frame: 'linear-gradient(180deg, #1E212B 0%, #151820 55%, #0F1117 100%)',
    frameLight: '#334155',
    frameDark: '#06070B',
    titleBg: 'linear-gradient(90deg, #0F1117 0%, #272B38 50%, #0F1117 100%)',
    titleText: '#F1F5F9',
    inner: '#0A0D12',
    accent: '#F59E0B',
    led: '#38BDF8',
    border: '#334155',
    btnBg: 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
    btnText: '#F8FAFC',
    text: '#F1F5F9',
    mutedText: '#94A3B8',
    rowActiveBg: '#B45309',
  },
};

function eraToDefaultGen(era: EraId): WinampGen {
  if (era === '1.0' || era === '3.1') return 'dosamp';
  if (era === '95') return 'classic291';
  if (era === 'xp') return 'mmd3';
  if (era === 'vista' || era === '7') return 'bento505';
  return 'wacup58';
}

function eraToDefaultSkin(era: EraId): WinampSkinId {
  if (era === '1.0' || era === '3.1') return 'amber';
  if (era === '95') return 'classic';
  if (era === 'xp') return 'mmd3';
  return 'bento';
}

const MUSEUM_SOUNDS = [
  { id: 'win31', label: 'Win 3.1 TADA! Brass Fanfare', run: () => soundEngine.playStartupChime('3.1') },
  { id: 'win95', label: 'Win 95 "Microsoft Sound" Pad', run: () => soundEngine.playStartupChime('95') },
  { id: 'win98', label: 'Win 98 Startup Harp Arpeggio', run: () => soundEngine.playStartupChime('98') },
  { id: 'win98down', label: 'Win 98 4-Note Shutdown Chime', run: () => soundEngine.playShutdownChime('98') },
  { id: 'winxp', label: 'Win XP Luna Rhodes Startup', run: () => soundEngine.playStartupChime('xp') },
  { id: 'winxpdown', label: 'Win XP Shutdown Melody', run: () => soundEngine.playShutdownChime('xp') },
  { id: 'win7', label: 'Vista / Win 7 Aero Glass Chime', run: () => soundEngine.playStartupChime('7') },
  { id: 'win11', label: 'Win 11 Fluent Fmaj9 Arpeggio', run: () => soundEngine.playStartupChime('11') },
  { id: 'usbin', label: 'USB Plug-In (C5-E5-G5)', run: () => soundEngine.playUsbInsert() },
  { id: 'usbout', label: 'USB Safely Remove (G5-D5-C5)', run: () => soundEngine.playUsbRemove() },
  { id: 'ding', label: 'Windows Volume Ding!', run: () => soundEngine.playVolumeDing('xp') },
  { id: 'dialup', label: '56k Dial-Up Handshake', run: () => soundEngine.playDialUp() },
  { id: 'buzz', label: 'Yahoo! Messenger BUZZ!!!', run: () => soundEngine.playYahooBuzz() },
  { id: 'cdburn', label: 'CD Burn Complete Chime', run: () => soundEngine.playCdBurnComplete() },
  { id: 'floppy', label: '1.44 MB Floppy Rattle', run: () => soundEngine.playFloppyRattle() },
];

/* Crisp inline SVG transport icons (zero emojis/dingbats) */
const IconPrev = () => (
  <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <rect x="1.5" y="2" width="1.8" height="8" />
    <polygon points="10.5,2 4,6 10.5,10" />
  </svg>
);
const IconPlay = () => (
  <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <polygon points="2.5,1.5 10.5,6 2.5,10.5" />
  </svg>
);
const IconPause = () => (
  <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <rect x="2.5" y="2" width="2.7" height="8" />
    <rect x="6.8" y="2" width="2.7" height="8" />
  </svg>
);
const IconStop = () => (
  <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <rect x="2.2" y="2.2" width="7.6" height="7.6" />
  </svg>
);
const IconNext = () => (
  <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <polygon points="1.5,2 8,6 1.5,10" />
    <rect x="8.7" y="2" width="1.8" height="8" />
  </svg>
);
const IconEject = () => (
  <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <polygon points="6,1.8 10.5,6.8 1.5,6.8" />
    <rect x="1.5" y="8.2" width="9" height="2" />
  </svg>
);
const IconStar: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
    <polygon
      points="8,1.5 10,5.6 14.5,6.2 11.2,9.3 12,13.8 8,11.6 4,13.8 4.8,9.3 1.5,6.2 6,5.6"
      fill={filled ? '#FACC15' : 'none'}
      stroke={filled ? '#B45309' : '#64748B'}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);
const AlbumArtSvg: React.FC<{ source: UnifiedMediaTrack['source']; accent: string }> = ({ source, accent }) => (
  <svg width="56" height="56" viewBox="0 0 56 56" className="shrink-0 rounded-sm border border-white/15" aria-hidden="true">
    <rect width="56" height="56" fill="#0B0F17" />
    {source === 'cd' ? (
      <>
        <circle cx="28" cy="28" r="21" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
        <path d="M28 7 A21 21 0 0 1 49 28 L28 28 Z" fill="#38BDF8" opacity="0.35" />
        <path d="M7 28 A21 21 0 0 0 28 49 L28 28 Z" fill="#F59E0B" opacity="0.35" />
        <circle cx="28" cy="28" r="7" fill="#0B0F17" stroke="#94A3B8" strokeWidth="1.2" />
      </>
    ) : source === 'local' ? (
      <>
        <circle cx="28" cy="28" r="21" fill="#18181B" stroke={accent} strokeWidth="1.5" />
        <circle cx="28" cy="28" r="15" fill="none" stroke="#334155" strokeWidth="0.9" />
        <circle cx="28" cy="28" r="10" fill={accent} />
        <circle cx="28" cy="28" r="2.8" fill="#0B0F17" />
      </>
    ) : (
      <>
        <polygon points="28,6 47,28 28,50 9,28" fill="#1E293B" stroke={accent} strokeWidth="1.6" />
        <polygon points="31,13 18,30 27,30 24,43 38,25 29,25" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
      </>
    )}
  </svg>
);

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const WinampApp: React.FC<{ windowId: string; props: Record<string, unknown> }> = ({ windowId, props }) => {
  const era = useSystem((s) => s.era);
  const isMinimized = useWindowManager((s) => Boolean(s.windows.find((w) => w.id === windowId)?.minimized));
  const isMinimizedRef = useRef(isMinimized);
  isMinimizedRef.current = isMinimized;

  const lib = useLocalMediaLibrary();
  const safeProps = props ?? {};

  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const dspRef = useRef<MediaDspChain | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const m3uInputRef = useRef<HTMLInputElement | null>(null);
  const peaksRef = useRef<number[]>(Array(32).fill(0));
  const plasmaTickRef = useRef(0);

  const manualSkinRef = useRef<WinampSkinId | null>(null);
  const preShadeHeightRef = useRef<number>(540);
  const [manualSkin, setManualSkin] = useState<WinampSkinId | null>(null);
  manualSkinRef.current = manualSkin;
  const [skinMenuOpen, setSkinMenuOpen] = useState(false);
  const [vizMode, setVizMode] = useState<VizMode>('spectrum');
  const [shadeMode, setShadeMode] = useState(false);
  const [scale2x, setScale2x] = useState(false);
  const [showEq, setShowEq] = useState(true);
  const [showPl, setShowPl] = useState(true);
  const [museumOpen, setMuseumOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [libFilter, setLibFilter] = useState<LibFilter>('all');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);

  // Jump-to-File (J) & Track Info (Alt+3) modals
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpQuery, setJumpQuery] = useState('');
  const [jumpCursor, setJumpCursor] = useState(0);
  const [infoOpen, setInfoOpen] = useState(false);
  const [newPlName, setNewPlName] = useState('');

  // Custom playlist ordering
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [dragRowIdx, setDragRowIdx] = useState<number | null>(null);

  // Audio DSP states
  const [eqOn, setEqOn] = useState(true);
  const [eqPreset, setEqPreset] = useState<EqPresetId>('flat');
  const [preamp, setPreamp] = useState(0);
  const [bands, setBands] = useState<number[]>(() => Array(10).fill(0));
  const [vol, setVol] = useState(85);
  const [balance, setBalance] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(true);

  const [activeTrackId, setActiveTrackId] = useState<string>('m-llama-intro');
  const [playing, setPlaying] = useState(false);
  const [curTime, setCurTime] = useState(0);
  const [duration, setDuration] = useState(12);
  const [statusBanner, setStatusBanner] = useState('');

  const gen = eraToDefaultGen(era);
  const activeSkin: WinampSkinId = manualSkin ?? eraToDefaultSkin(era);
  const th = SKIN_THEMES[activeSkin];
  const isBentoLayout = gen === 'bento505' || gen === 'wacup58';
  const isDosamp = gen === 'dosamp' && manualSkin === null;

  // Dynamically tighten WindowFrame bounds to eliminate empty outer dead space per era/mode
  useEffect(() => {
    const wm = useWindowManager.getState();
    const curWin = wm.windows.find((w) => w.id === windowId);
    if (!curWin || curWin.maximized) return;
    const baseW =
      era === '1.0' || era === '3.1'
        ? 420
        : era === '95'
          ? 456
          : era === 'xp'
            ? 480
            : era === 'vista' || era === '7'
              ? 740
              : 720;
    const baseH =
      era === '1.0' || era === '3.1'
        ? 460
        : era === '95'
          ? 540
          : era === 'xp'
            ? 560
            : 540;
    const maxW = Math.max(360, window.innerWidth - 24);
    const maxH = Math.max(120, window.innerHeight - 64);
    if (shadeMode) {
      if (curWin.h > 130) preShadeHeightRef.current = curWin.h;
      const targetW = Math.min(maxW, Math.round(scale2x ? baseW * 1.15 : baseW));
      wm.setBounds(windowId, { x: curWin.x, y: curWin.y, w: targetW, h: 108 });
    } else {
      const targetW = Math.min(maxW, Math.round(scale2x ? baseW * 1.18 : baseW));
      const desiredH = preShadeHeightRef.current > 180 ? Math.max(baseH, preShadeHeightRef.current) : baseH;
      const targetH = Math.min(maxH, Math.round(scale2x ? desiredH * 1.12 : desiredH));
      wm.setBounds(windowId, { x: curWin.x, y: curWin.y, w: targetW, h: targetH });
    }
  }, [era, shadeMode, scale2x, windowId]);

  // Build ordered queue merging catalog tracks (and syncing new additions automatically)
  const audioTracks = useMemo(
    () => lib.tracks.filter((t) => t.kind === 'audio' || t.source === 'vfs'),
    [lib.tracks],
  );

  useEffect(() => {
    setQueueIds((prev) => {
      const validIds = new Set(audioTracks.map((t) => t.id));
      const kept = prev.filter((id) => validIds.has(id));
      const keptSet = new Set(kept);
      const additions = audioTracks.map((t) => t.id).filter((id) => !keptSet.has(id));
      if (additions.length === 0 && kept.length === prev.length) return prev;
      return [...kept, ...additions];
    });
  }, [audioTracks]);

  const orderedTracks = useMemo(() => {
    const map = new Map(audioTracks.map((t) => [t.id, t]));
    const base = queueIds.map((id) => map.get(id)).filter((x): x is UnifiedMediaTrack => Boolean(x));
    if (selectedPlaylistId) {
      const pl = lib.playlists.find((p) => p.id === selectedPlaylistId);
      if (pl) {
        return pl.trackIds.map((id) => map.get(id)).filter((x): x is UnifiedMediaTrack => Boolean(x));
      }
    }
    if (libFilter === 'all') return base;
    return base.filter((t) => t.source === libFilter);
  }, [audioTracks, queueIds, selectedPlaylistId, lib.playlists, libFilter]);

  const activeTrack = useMemo(
    () => audioTracks.find((t) => t.id === activeTrackId) ?? orderedTracks[0] ?? audioTracks[0] ?? null,
    [audioTracks, activeTrackId, orderedTracks],
  );

  const activeIndexInQueue = orderedTracks.findIndex((t) => t.id === activeTrack?.id);

  // Initialize DSP chain lazily
  useEffect(() => {
    const dsp = createMediaDspChain();
    dspRef.current = dsp;
    return () => {
      try {
        audioRef.current?.pause();
      } catch {
        /* ignore */
      }
      dsp.dispose();
      dspRef.current = null;
      clearMediaSession('winamp');
    };
  }, []);

  const playTrackByObj = useCallback((track: UnifiedMediaTrack | undefined, autoPlay = true) => {
    if (!track || !audioRef.current) return;
    setActiveTrackId(track.id);
    audioRef.current.src = track.url;
    audioRef.current.load();
    dspRef.current?.connectElement(audioRef.current);
    if (autoPlay) {
      void audioRef.current
        .play()
        .then(() => {
          setPlaying(true);
          recordTrackPlay(track.id);
        })
        .catch(() => setPlaying(false));
    }
  }, []);

  const handleTogglePlay = useCallback(() => {
    const a = audioRef.current;
    if (!a || !activeTrack) return;
    if (!a.src || a.src === window.location.href) {
      a.src = activeTrack.url;
      a.load();
    }
    dspRef.current?.connectElement(a);
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      void a
        .play()
        .then(() => {
          setPlaying(true);
          recordTrackPlay(activeTrack.id);
        })
        .catch(() => setPlaying(false));
    }
  }, [playing, activeTrack]);

  const handleStop = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    a.pause();
    a.currentTime = 0;
    setCurTime(0);
    setPlaying(false);
  }, []);

  const handleNext = useCallback(() => {
    if (orderedTracks.length === 0) return;
    const nextIdx = shuffle
      ? Math.floor(Math.random() * orderedTracks.length)
      : (Math.max(0, activeIndexInQueue) + 1) % orderedTracks.length;
    playTrackByObj(orderedTracks[nextIdx], true);
  }, [orderedTracks, shuffle, activeIndexInQueue, playTrackByObj]);

  const handlePrev = useCallback(() => {
    if (orderedTracks.length === 0) return;
    const prevIdx = (Math.max(0, activeIndexInQueue) - 1 + orderedTracks.length) % orderedTracks.length;
    playTrackByObj(orderedTracks[prevIdx], true);
  }, [orderedTracks, activeIndexInQueue, playTrackByObj]);

  // Handle incoming fileId prop or external Winamp enqueue/play commands
  const handledPropRef = useRef<string | null>(null);
  useEffect(() => {
    const fid = typeof safeProps.fileId === 'string' ? safeProps.fileId : null;
    if (!fid || handledPropRef.current === fid) return;
    const node = vfsGetNode(fid);
    if (!node) return;
    const resolved = resolveVfsMediaSource(node.content);
    if (!resolved.url) return;
    handledPropRef.current = fid;
    const match = audioTracks.find((t) => t.vfsId === fid);
    if (match) {
      playTrackByObj(match, true);
    } else {
      playTrackByObj(
        {
          id: `ext-${fid}`,
          source: 'vfs',
          kind: 'audio',
          title: node.name,
          artist: 'Shared VFS',
          album: 'Shared VFS',
          year: '',
          durationSec: 0,
          url: resolved.url,
          vfsId: fid,
          addedAt: Date.now(),
          playCount: 0,
          rating: 0,
        },
        true,
      );
    }
  }, [safeProps.fileId, audioTracks, playTrackByObj]);

  useEffect(() => {
    const onCmd = (ev: Event) => {
      const d = (ev as CustomEvent<{ action: 'play' | 'enqueue'; nodeId?: string; blob?: Blob; name?: string }>).detail;
      if (!d) return;
      if (d.blob) {
        const title = d.name ?? 'Recorded Audio.wav';
        const rid = registerRuntimeMedia(d.blob, title, 'audio');
        const url = resolveVfsMediaSource(`__RUNTIME_MEDIA__:${rid}`).url;
        if (!url) return;
        const item: UnifiedMediaTrack = {
          id: `cmd-${rid}`,
          source: 'local',
          kind: 'audio',
          title,
          artist: 'Sound Recorder',
          album: 'Recordings',
          year: new Date().getFullYear().toString(),
          durationSec: 0,
          url,
          addedAt: Date.now(),
          playCount: 0,
          rating: 0,
        };
        if (d.action === 'play') playTrackByObj(item, true);
      } else if (d.nodeId) {
        const found = audioTracks.find((t) => t.vfsId === d.nodeId);
        if (found && d.action === 'play') playTrackByObj(found, true);
      }
    };
    window.addEventListener('wes:winamp-command', onCmd);
    return () => window.removeEventListener('wes:winamp-command', onCmd);
  }, [audioTracks, playTrackByObj]);

  // Publish live SMTC state for Taskbar Volume Flyout & Lock Screen
  useEffect(() => {
    if (!activeTrack) return;
    publishMediaSession(
      {
        activePlayer: 'winamp',
        title: activeTrack.title,
        artist: activeTrack.artist,
        duration,
        currentTime: curTime,
        isPlaying: playing,
        hasVideo: false,
      },
      { toggle: handleTogglePlay, next: handleNext, prev: handlePrev },
    );
  }, [activeTrack, duration, curTime, playing, handleTogglePlay, handleNext, handlePrev]);

  // Sync EQ & mixer params
  useEffect(() => { dspRef.current?.setEqEnabled(eqOn); }, [eqOn]);
  useEffect(() => { dspRef.current?.setPreampDb(preamp); }, [preamp]);
  useEffect(() => { dspRef.current?.setPlayerVolume(vol / 100); }, [vol]);
  useEffect(() => { dspRef.current?.setBalance(balance); }, [balance]);

  // Real 60fps FFT Canvas Visualizer (pauses ONLY draw frames when minimized!)
  useEffect(() => {
    if (vizMode === 'off') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const render = () => {
      raf = window.requestAnimationFrame(render);
      if (isMinimizedRef.current) return;
      const w = canvas.width;
      const h = canvas.height;
      const analyser = dspRef.current?.getAnalyser();

      if (vizMode === 'milkdrop') {
        plasmaTickRef.current += playing ? 0.068 : 0.015;
        ctx.fillStyle = 'rgba(4, 8, 12, 0.24)';
        ctx.fillRect(0, 0, w, h);
        const freq = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
        if (freq && playing) analyser?.getByteFrequencyData(freq);
        const energy = freq ? freq.slice(0, 12).reduce((a, b) => a + b, 0) / (12 * 255) : 0.08;
        const cx = w / 2;
        const cy = h / 2;
        for (let i = 0; i < 6; i++) {
          const r = 4 + i * 4.2 + energy * 14 + Math.sin(plasmaTickRef.current + i) * 3;
          ctx.beginPath();
          ctx.strokeStyle = `hsla(${(plasmaTickRef.current * 48 + i * 52) % 360}, 95%, 60%, 0.78)`;
          ctx.lineWidth = 1.4;
          ctx.ellipse(
            cx + Math.cos(plasmaTickRef.current * 0.9 + i) * 12,
            cy + Math.sin(plasmaTickRef.current * 1.1 + i) * 5,
            r * 1.35,
            r * 0.55,
            plasmaTickRef.current * 0.25 + i * 0.2,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
        return;
      }

      ctx.fillStyle = th.inner;
      ctx.fillRect(0, 0, w, h);

      if (vizMode === 'scope') {
        const wave = analyser ? new Uint8Array(analyser.fftSize) : null;
        if (wave && playing) analyser?.getByteTimeDomainData(wave);
        ctx.strokeStyle = th.led;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const len = wave ? wave.length : 64;
        for (let i = 0; i < len; i++) {
          const v = wave && playing ? wave[i] / 128 - 1 : 0;
          const x = (i / (len - 1)) * w;
          const y = h / 2 + v * (h * 0.44);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        return;
      }

      // Spectrum + falling peak-hold caps
      const barCount = Math.min(26, Math.max(16, Math.floor(w / 5)));
      const bw = Math.max(2, Math.floor(w / barCount) - 1);
      const freq = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
      if (freq && playing) analyser?.getByteFrequencyData(freq);
      for (let i = 0; i < barCount; i++) {
        const raw = freq && playing ? freq[Math.floor((i / barCount) * 48)] / 255 : 0;
        const barH = Math.max(1, Math.round(raw * (h - 2)));
        if (barH >= peaksRef.current[i]) peaksRef.current[i] = barH;
        else peaksRef.current[i] = Math.max(1, peaksRef.current[i] - 0.55);

        const x = i * (bw + 1) + 1;
        for (let y = 0; y < barH; y += 2) {
          const ratio = y / h;
          ctx.fillStyle =
            activeSkin === 'classic'
              ? ratio > 0.72
                ? '#EF4444'
                : ratio > 0.45
                  ? '#FACC15'
                  : '#22C55E'
              : th.led;
          ctx.fillRect(x, h - y - 2, bw, 1.5);
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x, h - Math.round(peaksRef.current[i]) - 2, bw, 1.4);
      }
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [vizMode, playing, activeSkin, th.inner, th.led]);

  // Keyboard hotkeys: J (Jump to File), Alt+3 (ID3 Info), Escape (close modals)
  const jumpMatches = useMemo(() => {
    const q = jumpQuery.trim().toLowerCase();
    if (!q) return audioTracks;
    return audioTracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q),
    );
  }, [audioTracks, jumpQuery]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (e.key === 'Escape') {
      setJumpOpen(false);
      setInfoOpen(false);
      setSkinMenuOpen(false);
      return;
    }
    if (e.altKey && e.key === '3') {
      e.preventDefault();
      setInfoOpen((v) => !v);
      return;
    }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'j' || e.key === 'J') {
      e.preventDefault();
      setJumpQuery('');
      setJumpCursor(0);
      setJumpOpen(true);
    }
  };

  const applyPreset = (id: EqPresetId) => {
    setEqPreset(id);
    const p = EQ_PRESETS[id];
    setPreamp(p.preamp);
    setBands([...p.bands]);
    dspRef.current?.setAllBands(p.bands, p.preamp);
  };

  const cycleViz = () => {
    setVizMode((prev) =>
      prev === 'spectrum' ? 'scope' : prev === 'scope' ? 'milkdrop' : prev === 'milkdrop' ? 'off' : 'spectrum',
    );
  };

  const handleImportFiles = async (files: FileList | File[]) => {
    const imported = await ingestLocalMediaFiles(files);
    if (imported.length === 0) {
      setStatusBanner('No supported audio files found (.mp3/.wav/.ogg/.flac/.m4a)');
      return;
    }
    setQueueIds((prev) => [...prev, ...imported.map((x) => x.id).filter((id) => !prev.includes(id))]);
    setStatusBanner(`Imported ${imported.length} file(s) to ${lib.storageMode === 'indexeddb' ? 'IndexedDB' : 'session memory'}`);
    playTrackByObj(imported[0], true);
    emitOsNotification({
      title: 'Winamp Library Updated',
      body: `Added ${imported.length} track(s) persistently (${lib.storageMode.toUpperCase()})`,
      appName: 'Winamp',
      iconKind: 'system',
    });
  };

  const handleImportPlaylistFile = async (file: File) => {
    const text = await file.text();
    const parsed = parsePlaylistFile(text, file.name, audioTracks);
    const matched = parsed.map((p) => p.matchedTrackId).filter((id): id is string => Boolean(id));
    if (matched.length > 0) {
      const pl = createPlaylist(file.name.replace(/\.[^.]+$/, ''), matched);
      setSelectedPlaylistId(pl.id);
      setStatusBanner(`Imported ${matched.length}/${parsed.length} tracks from ${file.name}`);
    } else {
      setStatusBanner(`Parsed ${parsed.length} entries in ${file.name} (no local matches)`);
    }
  };

  const handleExportPlaylist = (fmt: 'm3u' | 'pls') => {
    const name = selectedPlaylistId
      ? lib.playlists.find((p) => p.id === selectedPlaylistId)?.name ?? 'Winamp_Playlist'
      : 'Winamp_Playlist';
    const content = fmt === 'm3u' ? exportPlaylistM3U(orderedTracks, name) : exportPlaylistPLS(orderedTracks, name);
    const fileName = `${name.replace(/[^a-zA-Z0-9_-]/g, '_')}.${fmt}`;
    downloadPlaylistFile(content, fileName);
    const saved = savePlaylistToVfs(content, fileName);
    setStatusBanner(saved ? `Exported & saved C:\\Music\\${saved}` : `Downloaded ${fileName}`);
    emitOsNotification({
      title: `Exported .${fmt.toUpperCase()}`,
      body: saved ? `Saved C:\\Music\\${saved}` : `Downloaded ${fileName}`,
      appName: 'Winamp',
      iconKind: 'system',
    });
  };

  const handleRemoveTrack = async (track: UnifiedMediaTrack) => {
    if (track.source === 'local') {
      await deleteLocalMediaTrack(track.id);
      setStatusBanner(`Removed ${track.title} from IndexedDB`);
    } else {
      setQueueIds((prev) => prev.filter((id) => id !== track.id));
    }
  };

  const handleRowDrop = (targetIdx: number) => {
    if (dragRowIdx === null || dragRowIdx === targetIdx || selectedPlaylistId || libFilter !== 'all') return;
    setQueueIds((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragRowIdx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
    setDragRowIdx(null);
  };

  const eqCurvePoints = useMemo(() => {
    return bands
      .map((g, i) => {
        const x = 4 + (i / 9) * 112;
        const y = 18 - (g / 12) * 13;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [bands]);

  const progressPct = duration > 0 ? Math.min(100, (curTime / duration) * 100) : 0;
  const brandTitle = isDosamp
    ? 'DOSAMP 0.8 (1997)'
    : gen === 'mmd3'
      ? 'WINAMP 3.0 MMD3'
      : gen === 'bento505'
        ? 'WINAMP 5.05 BENTO'
        : gen === 'wacup58'
          ? 'WINAMP 5.8 WACUP'
          : 'WINAMP 2.91';

  return (
    <div
      ref={containerRef}
      data-testid="winamp-app"
      dir="ltr"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="h-full w-full min-h-0 flex flex-col overflow-auto p-1 select-none font-mono outline-none relative"
      style={{
        background: dragOver
          ? 'radial-gradient(circle at center, #1E3A8A 0%, #090C12 100%)'
          : '#0A0D12',
        color: th.text,
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer.types.includes('Files')) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          void handleImportFiles(e.dataTransfer.files);
        }
      }}
    >
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 12)}
        onEnded={() => {
          if (repeat || activeIndexInQueue < orderedTracks.length - 1 || shuffle) handleNext();
          else setPlaying(false);
        }}
        className="hidden"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void handleImportFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={m3uInputRef}
        type="file"
        accept=".m3u,.m3u8,.pls"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImportPlaylistFile(f);
          e.target.value = '';
        }}
      />

      {/* EDGE-TO-EDGE TACTILE WINAMP CHASSIS */}
      <div
        className="w-full h-full flex flex-col gap-1 min-h-0"
      >
        {/* TOP TITLE / SKIN BAR */}
        <div
          className="px-2 py-1 flex items-center justify-between gap-1 text-[9.5px] font-bold border relative"
          style={{
            background: th.titleBg,
            color: th.titleText,
            borderColor: th.border,
          }}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <svg width="11" height="11" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
              <polygon points="9,1 3,9 7.5,9 6,15 13,6.8 8.5,6.8" fill="#FACC15" stroke="#B45309" strokeWidth="0.8" />
            </svg>
            <span className="truncate tracking-wider">{brandTitle}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0 text-[8.5px]">
            <button
              type="button"
              title="Switch Skin"
              onClick={() => setSkinMenuOpen((v) => !v)}
              className="px-1 py-0.5 bg-black/45 border border-white/25 hover:bg-white/20 cursor-pointer"
            >
              SKIN
            </button>
            <button
              type="button"
              title="Sound Museum Heritage Chimes"
              onClick={() => setMuseumOpen((v) => !v)}
              className={`px-1 py-0.5 border border-white/25 cursor-pointer ${museumOpen ? 'bg-amber-500 text-black' : 'bg-black/45 hover:bg-white/20'}`}
            >
              SFX
            </button>
            <button
              type="button"
              title="2X DoubleSize"
              onClick={() => setScale2x((v) => !v)}
              className={`px-1 py-0.5 border border-white/25 cursor-pointer ${scale2x ? 'bg-emerald-500 text-black' : 'bg-black/45 hover:bg-white/20'}`}
            >
              2X
            </button>
            <button
              type="button"
              title="WindowShade"
              onClick={() => setShadeMode((v) => !v)}
              className="px-1 py-0.5 bg-black/45 border border-white/25 hover:bg-white/20 cursor-pointer"
            >
              {shadeMode ? '+' : '_'}
            </button>
          </div>

          {skinMenuOpen && (
            <div className="absolute right-1 top-full mt-0.5 w-40 bg-[#0F172A] border border-sky-400/50 shadow-xl z-40 py-1 text-[9.5px] text-white">
              <button
                type="button"
                onClick={() => {
                  setManualSkin(null);
                  setSkinMenuOpen(false);
                }}
                className={`w-full text-left px-2 py-1 hover:bg-sky-600 cursor-pointer ${manualSkin === null ? 'text-amber-300 font-bold' : ''}`}
              >
                Auto (Match {era.toUpperCase()})
              </button>
              <div className="my-0.5 border-t border-white/15" />
              {(Object.keys(SKIN_THEMES) as WinampSkinId[]).map((sid) => (
                <button
                  key={sid}
                  type="button"
                  onClick={() => {
                    setManualSkin(sid);
                    setSkinMenuOpen(false);
                  }}
                  className={`w-full text-left px-2 py-1 hover:bg-sky-600 cursor-pointer ${activeSkin === sid && manualSkin !== null ? 'text-emerald-300 font-bold' : ''}`}
                >
                  {SKIN_THEMES[sid].label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* SHADE MODE STRIP */}
        {shadeMode ? (
          <div
            className="px-2 py-1 border flex items-center justify-between gap-2 text-[9.5px]"
            style={{ background: th.frame, borderColor: th.border }}
          >
            <span className="font-bold shrink-0" style={{ color: th.led }}>
              {formatTimeMMSS(curTime)}
            </span>
            <span className="truncate flex-1" style={{ color: th.led }}>
              {activeTrack ? `${activeTrack.artist} - ${activeTrack.title}` : 'Stopped'}
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              <button type="button" onClick={handlePrev} className="p-1 bg-black/40 border border-white/20 cursor-pointer"><IconPrev /></button>
              <button type="button" onClick={handleTogglePlay} className="p-1 bg-black/40 border border-white/20 cursor-pointer">{playing ? <IconPause /> : <IconPlay />}</button>
              <button type="button" onClick={handleStop} className="p-1 bg-black/40 border border-white/20 cursor-pointer"><IconStop /></button>
              <button type="button" onClick={handleNext} className="p-1 bg-black/40 border border-white/20 cursor-pointer"><IconNext /></button>
            </div>
          </div>
        ) : isDosamp ? (
          /* 1.0 / 3.1 DOSAMP 0.8 ASCII CONSOLE DECK */
          <div
            className="border-2 p-2 space-y-2 text-[10px]"
            style={{ background: '#090500', borderColor: '#F59E0B', color: '#FBBF24' }}
          >
            <div className="border-b border-amber-500/50 pb-1 flex justify-between">
              <span>C:\DOSAMP&gt; {playing ? 'PLAYING' : 'READY'}</span>
              <span>{formatTimeMMSS(curTime)} / {formatTimeMMSS(duration)}</span>
            </div>
            <div className="truncate font-bold">
              [{activeIndexInQueue + 1}/{orderedTracks.length}] {activeTrack?.artist} - {activeTrack?.title}
            </div>
            <canvas ref={canvasRef} width={260} height={30} onClick={cycleViz} className="w-full h-[30px] border border-amber-500/40 cursor-pointer" />
            <div className="flex flex-wrap gap-1 text-[9px]">
              <button type="button" onClick={handlePrev} className="px-1.5 py-0.5 border border-amber-500 cursor-pointer">[PREV]</button>
              <button type="button" onClick={handleTogglePlay} className="px-1.5 py-0.5 border border-amber-500 bg-amber-500 text-black font-bold cursor-pointer">
                {playing ? '[PAUS]' : '[PLAY]'}
              </button>
              <button type="button" onClick={handleStop} className="px-1.5 py-0.5 border border-amber-500 cursor-pointer">[STOP]</button>
              <button type="button" onClick={handleNext} className="px-1.5 py-0.5 border border-amber-500 cursor-pointer">[NEXT]</button>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="px-1.5 py-0.5 border border-amber-500 cursor-pointer">[LOAD]</button>
              <button type="button" onClick={() => setJumpOpen(true)} className="px-1.5 py-0.5 border border-amber-500 cursor-pointer">[JUMP]</button>
            </div>
          </div>
        ) : (
          /* CLASSIC 2.91 / MMD3 / BENTO 5.05 / WACUP 5.8 MAIN DECK */
          <div
            className="border p-2 space-y-1.5"
            style={{
              background: th.frame,
              borderTopColor: th.frameLight,
              borderLeftColor: th.frameLight,
              borderRightColor: th.frameDark,
              borderBottomColor: th.frameDark,
            }}
          >
            {/* Top readout row */}
            <div className="flex items-stretch gap-2">
              {isBentoLayout && activeTrack && <AlbumArtSvg source={activeTrack.source} accent={th.accent} />}

              {/* Left Clutter Bar (O A I D V) */}
              {!isBentoLayout && (
                <div className="flex flex-col justify-between text-[8px] font-bold shrink-0">
                  {([
                    ['O', 'Options / Add Files', () => fileInputRef.current?.click()],
                    ['A', 'Always Compact / Shade', () => setShadeMode(true)],
                    ['I', 'Track Info (Alt+3)', () => setInfoOpen(true)],
                    ['D', 'DoubleSize 2X', () => setScale2x((v) => !v)],
                    ['V', 'Cycle Visualizer', cycleViz],
                  ] as const).map(([ch, title, fn]) => (
                    <button
                      key={ch}
                      type="button"
                      title={title}
                      onClick={fn}
                      className="w-3.5 h-3 flex items-center justify-center bg-black/50 border border-white/20 hover:bg-amber-400 hover:text-black cursor-pointer"
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              )}

              {/* LED Timer + Canvas Visualizer */}
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-1.5 px-1.5 py-1 border border-black/80" style={{ background: th.inner }}>
                  <div className="leading-none shrink-0">
                    <div className="text-[19px] font-black tracking-widest" style={{ color: th.led }}>
                      {formatTimeMMSS(curTime)}
                    </div>
                    <div className="text-[7.5px] opacity-75 mt-0.5" style={{ color: th.led }}>
                      {activeTrack?.bitrateKbps ?? 128} kbps · {Math.round((activeTrack?.sampleRateHz ?? 44100) / 1000)} kHz
                    </div>
                  </div>
                  <div className="flex-1 min-w-[78px] h-[34px] relative">
                    {vizMode !== 'off' ? (
                      <canvas
                        ref={canvasRef}
                        width={isBentoLayout ? 180 : 124}
                        height={34}
                        onClick={cycleViz}
                        title="Click to cycle: Spectrum / Oscilloscope / Milkdrop / Off"
                        className="w-full h-full cursor-pointer border border-white/10"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={cycleViz}
                        className="w-full h-full border border-white/15 text-[8px] flex items-center justify-center opacity-70 cursor-pointer"
                      >
                        VIS OFF
                      </button>
                    )}
                  </div>
                </div>

                {/* Scrolling Title Marquee */}
                <div
                  className="px-1.5 py-0.5 border border-black/70 text-[9.5px] truncate cursor-pointer"
                  style={{ background: th.inner, color: th.led }}
                  onClick={() => setInfoOpen(true)}
                  title="Click or Alt+3 for ID3 Track Info"
                >
                  {activeTrack
                    ? `${activeIndexInQueue + 1}. ${activeTrack.artist} — ${activeTrack.title} (${formatTimeMMSS(duration)})`
                    : 'No track loaded'}
                </div>
              </div>
            </div>

            {/* Waveform / Seek Scrub Slider */}
            <div className="space-y-0.5">
              <div
                className="relative h-3 rounded-xs overflow-hidden border border-black/80 cursor-pointer"
                style={{ background: th.inner }}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  if (audioRef.current && duration > 0) {
                    audioRef.current.currentTime = ratio * duration;
                    setCurTime(ratio * duration);
                  }
                }}
              >
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${progressPct}%`,
                    background: `linear-gradient(90deg, ${th.accent}, ${th.led})`,
                  }}
                />
                {gen === 'wacup58' && (
                  <div className="absolute inset-0 flex items-center justify-between px-0.5 pointer-events-none opacity-45">
                    {Array.from({ length: 48 }, (_, i) => (
                      <span
                        key={i}
                        className="w-[2px] bg-white"
                        style={{ height: `${30 + ((i * 37) % 60)}%` }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Transport Buttons + Volume/Balance */}
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-0.5">
                {[
                  { label: 'Prev', fn: handlePrev, icon: <IconPrev /> },
                  { label: 'Play/Pause', fn: handleTogglePlay, icon: playing ? <IconPause /> : <IconPlay /> },
                  { label: 'Stop', fn: handleStop, icon: <IconStop /> },
                  { label: 'Next', fn: handleNext, icon: <IconNext /> },
                  { label: 'Add PC Files', fn: () => fileInputRef.current?.click(), icon: <IconEject /> },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    title={btn.label}
                    onClick={btn.fn}
                    className="w-6 h-5 flex items-center justify-center border border-black cursor-pointer active:translate-y-[1px]"
                    style={{ background: th.btnBg, color: th.btnText }}
                  >
                    {btn.icon}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-[8px]">
                <label className="flex items-center gap-0.5">
                  <span>VOL</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={vol}
                    onChange={(e) => setVol(Number(e.target.value))}
                    className="w-12 h-2 cursor-pointer accent-amber-400"
                  />
                </label>
                <label className="flex items-center gap-0.5">
                  <span>BAL</span>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.1}
                    value={balance}
                    onChange={(e) => setBalance(Number(e.target.value))}
                    className="w-9 h-2 cursor-pointer accent-sky-400"
                  />
                </label>
              </div>
            </div>

            {/* Toggle Pills Row */}
            <div className="flex flex-wrap items-center justify-between gap-1 text-[8px] font-bold">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setShuffle((v) => !v)}
                  className={`px-1.5 py-0.5 border border-black cursor-pointer ${shuffle ? 'bg-emerald-500 text-black' : 'bg-black/45 text-slate-300'}`}
                >
                  SHF
                </button>
                <button
                  type="button"
                  onClick={() => setRepeat((v) => !v)}
                  className={`px-1.5 py-0.5 border border-black cursor-pointer ${repeat ? 'bg-emerald-500 text-black' : 'bg-black/45 text-slate-300'}`}
                >
                  REP
                </button>
                <button
                  type="button"
                  onClick={() => setJumpOpen(true)}
                  className="px-1.5 py-0.5 border border-black bg-black/45 hover:bg-amber-400 hover:text-black cursor-pointer"
                >
                  JUMP (J)
                </button>
                <button
                  type="button"
                  onClick={() => setInfoOpen(true)}
                  className="px-1.5 py-0.5 border border-black bg-black/45 hover:bg-sky-400 hover:text-black cursor-pointer"
                >
                  ID3
                </button>
              </div>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setShowEq((v) => !v)}
                  className={`px-1.5 py-0.5 border border-black cursor-pointer ${showEq ? 'bg-amber-400 text-black' : 'bg-black/45 text-slate-300'}`}
                >
                  EQ
                </button>
                <button
                  type="button"
                  onClick={() => setShowPl((v) => !v)}
                  className={`px-1.5 py-0.5 border border-black cursor-pointer ${showPl ? 'bg-amber-400 text-black' : 'bg-black/45 text-slate-300'}`}
                >
                  PL
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 10-BAND GRAPHIC EQUALIZER */}
        {!shadeMode && showEq && (
          <div className="border p-1.5 space-y-1" style={{ background: th.frame, borderColor: th.border }}>
            <div className="flex items-center justify-between gap-1 text-[8.5px]">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEqOn((v) => !v)}
                  className={`px-1.5 py-0.5 border border-black font-bold cursor-pointer ${eqOn ? 'bg-emerald-500 text-black' : 'bg-black/50 text-slate-300'}`}
                >
                  EQ {eqOn ? 'ON' : 'OFF'}
                </button>
                <svg width="108" height="22" viewBox="0 0 120 26" className="border border-white/15 shrink-0" style={{ background: th.inner }}>
                  <line x1="0" y1="13" x2="120" y2="13" stroke="rgba(255,255,255,0.2)" strokeDasharray="2 2" />
                  <polyline points={eqCurvePoints} fill="none" stroke={th.led} strokeWidth="1.6" />
                </svg>
              </div>
              <select
                value={eqPreset}
                onChange={(e) => applyPreset(e.target.value as EqPresetId)}
                className="bg-black/80 border border-white/25 px-1 py-0.5 text-[8.5px] text-white outline-none"
              >
                {(Object.keys(EQ_PRESETS) as EqPresetId[]).map((id) => (
                  <option key={id} value={id}>{EQ_PRESETS[id].label}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-11 gap-0.5 items-end text-center text-[7px]">
              <label className="flex flex-col items-center gap-0.5">
                <input
                  type="range"
                  min={-12}
                  max={12}
                  value={preamp}
                  onChange={(e) => setPreamp(Number(e.target.value))}
                  className="w-4 h-12 cursor-pointer accent-amber-400"
                  style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                />
                <span className="text-amber-300 font-bold">PRE</span>
              </label>
              {bands.map((g, i) => (
                <label key={EQ_BAND_LABELS[i]} className="flex flex-col items-center gap-0.5">
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    value={g}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setBands((prev) => {
                        const next = [...prev];
                        next[i] = v;
                        return next;
                      });
                      dspRef.current?.setBandGain(i, v);
                    }}
                    className="w-4 h-12 cursor-pointer accent-emerald-400"
                    style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                  />
                  <span className="opacity-85">{EQ_BAND_LABELS[i]}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* PLAYLIST + OPTIONAL BENTO MEDIA LIBRARY SIDEBAR */}
        {!shadeMode && showPl && (
          <div className="border p-1.5 flex flex-col gap-1.5" style={{ background: th.frame, borderColor: th.border }}>
            <div className="flex flex-wrap items-center justify-between gap-1 text-[8px]">
              <span className="font-bold" style={{ color: th.accent }}>
                PLAYLIST ({orderedTracks.length}) · {lib.storageMode.toUpperCase()}
              </span>
              <div className="flex flex-wrap gap-0.5">
                <button type="button" onClick={() => fileInputRef.current?.click()} className="px-1.5 py-0.5 border border-white/25 hover:bg-white/15 cursor-pointer">+ PC</button>
                <button type="button" onClick={() => m3uInputRef.current?.click()} className="px-1.5 py-0.5 border border-white/25 hover:bg-white/15 cursor-pointer">IMP</button>
                <button type="button" onClick={() => handleExportPlaylist('m3u')} className="px-1.5 py-0.5 border border-white/25 hover:bg-white/15 cursor-pointer">.M3U</button>
                <button type="button" onClick={() => handleExportPlaylist('pls')} className="px-1.5 py-0.5 border border-white/25 hover:bg-white/15 cursor-pointer">.PLS</button>
              </div>
            </div>

            <div className={`flex gap-1.5 min-h-[118px] ${isBentoLayout ? 'flex-row' : 'flex-col'}`}>
              {isBentoLayout && (
                <div className="w-[126px] shrink-0 border border-white/15 p-1 text-[8.5px] space-y-0.5 overflow-y-auto max-h-[156px]" style={{ background: th.inner }}>
                  <div className="font-bold text-amber-300 px-1 pb-0.5 border-b border-white/10">LIBRARY</div>
                  {([
                    ['all', `All (${audioTracks.length})`],
                    ['local', `Local PC (${lib.localCount})`],
                    ['vfs', `VFS Music (${lib.vfsCount})`],
                    ['cd', `Drive D: CD (${lib.cdCount})`],
                    ['builtin', `Museum (${lib.builtinCount})`],
                  ] as const).map(([fid, label]) => (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => {
                        setSelectedPlaylistId(null);
                        setLibFilter(fid);
                      }}
                      className={`w-full text-left px-1 py-0.5 cursor-pointer ${
                        !selectedPlaylistId && libFilter === fid ? 'bg-amber-500 text-black font-bold' : 'hover:bg-white/10'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <div className="font-bold text-sky-300 px-1 pt-1 border-t border-white/10">PLAYLISTS</div>
                  {lib.playlists.map((pl) => (
                    <div key={pl.id} className="flex items-center justify-between gap-0.5">
                      <button
                        type="button"
                        onClick={() => setSelectedPlaylistId(pl.id)}
                        className={`flex-1 truncate text-left px-1 py-0.5 cursor-pointer ${
                          selectedPlaylistId === pl.id ? 'bg-sky-500 text-black font-bold' : 'hover:bg-white/10'
                        }`}
                      >
                        {pl.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deletePlaylist(pl.id);
                          if (selectedPlaylistId === pl.id) setSelectedPlaylistId(null);
                        }}
                        className="px-1 text-rose-400 cursor-pointer"
                      >
                        x
                      </button>
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newPlName.trim()) return;
                      createPlaylist(newPlName, orderedTracks.map((t) => t.id));
                      setNewPlName('');
                    }}
                    className="flex gap-0.5 pt-1"
                  >
                    <input
                      value={newPlName}
                      onChange={(e) => setNewPlName(e.target.value)}
                      placeholder="New..."
                      className="w-full bg-black border border-white/25 px-1 text-[8px] outline-none select-text"
                    />
                    <button type="submit" className="px-1 bg-white/15 border border-white/25 cursor-pointer">+</button>
                  </form>
                </div>
              )}

              {/* Drag-to-Reorder Track List */}
              <div className="flex-1 min-w-0 max-h-[156px] overflow-y-auto border border-white/15 p-0.5 space-y-0.5" style={{ background: th.inner }}>
                {orderedTracks.length === 0 ? (
                  <div className="p-3 text-center text-[9px] opacity-65">No tracks in this view. Drop MP3/WAV/OGG here!</div>
                ) : (
                  orderedTracks.map((item, idx) => {
                    const active = item.id === activeTrack?.id;
                    return (
                      <div
                        key={item.id}
                        draggable={!selectedPlaylistId && libFilter === 'all'}
                        onDragStart={() => setDragRowIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleRowDrop(idx)}
                        onDoubleClick={() => playTrackByObj(item, true)}
                        className="flex items-center justify-between gap-1.5 px-1.5 py-0.5 cursor-pointer text-[9px]"
                        style={{
                          background: active ? th.rowActiveBg : 'transparent',
                          color: active ? '#FFFFFF' : th.led,
                        }}
                      >
                        <span className="truncate flex-1">
                          {idx + 1}. {item.artist} - {item.title}
                        </span>
                        <span className="shrink-0 opacity-75 text-[8px]">
                          {item.durationSec > 0 ? formatTimeMMSS(item.durationSec) : item.source.toUpperCase()}
                        </span>
                        <button
                          type="button"
                          title={item.source === 'local' ? 'Delete from IndexedDB' : 'Remove from queue'}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleRemoveTrack(item);
                          }}
                          className="px-1 opacity-70 hover:text-rose-400 cursor-pointer"
                        >
                          x
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="text-[8px] flex items-center justify-between opacity-75">
              <span className="truncate">{statusBanner || 'Drag .mp3/.wav/.ogg/.flac anywhere on Winamp to persist'}</span>
              {!isBentoLayout && (
                <button
                  type="button"
                  onClick={() => setLibFilter((f) => (f === 'all' ? 'local' : f === 'local' ? 'vfs' : f === 'vfs' ? 'cd' : 'all'))}
                  className="shrink-0 underline cursor-pointer"
                >
                  Filter: {libFilter.toUpperCase()}
                </button>
              )}
            </div>
          </div>
        )}

        {/* SOUND MUSEUM HERITAGE DRAWER */}
        {museumOpen && (
          <div className="border p-2 space-y-1.5 bg-black/90 border-amber-400/50 text-[9px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-300">WINDOWS SOUND MUSEUM (1992-2026)</span>
              <button type="button" onClick={() => setMuseumOpen(false)} className="px-1.5 border border-white/25 cursor-pointer">x</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-36 overflow-y-auto">
              {MUSEUM_SOUNDS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.syncVolume();
                    s.run();
                  }}
                  className="text-left px-2 py-1 bg-white/5 hover:bg-amber-400/25 border border-white/10 cursor-pointer truncate"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* JUMP TO FILE MODAL (J HOTKEY) */}
      {jumpOpen && (
        <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-2 z-50">
          <div className="w-[300px] max-w-full bg-[#C0C0C0] text-black border-2 border-black shadow-2xl p-2 space-y-1.5 text-[10px]">
            <div className="px-1.5 py-0.5 bg-[#000080] text-white font-bold flex items-center justify-between">
              <span>Jump to File (J)</span>
              <button type="button" onClick={() => setJumpOpen(false)} className="px-1 bg-[#C0C0C0] text-black border border-black cursor-pointer">x</button>
            </div>
            <input
              autoFocus
              value={jumpQuery}
              onChange={(e) => {
                setJumpQuery(e.target.value);
                setJumpCursor(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setJumpCursor((c) => Math.min(jumpMatches.length - 1, c + 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setJumpCursor((c) => Math.max(0, c - 1));
                } else if (e.key === 'Enter' && jumpMatches[jumpCursor]) {
                  playTrackByObj(jumpMatches[jumpCursor], true);
                  setJumpOpen(false);
                } else if (e.key === 'Escape') {
                  setJumpOpen(false);
                }
              }}
              placeholder="Search title, artist, album..."
              className="w-full bg-white border border-black px-1.5 py-1 outline-none select-text"
            />
            <div className="max-h-36 overflow-y-auto bg-white border border-black divide-y divide-slate-200">
              {jumpMatches.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    playTrackByObj(t, true);
                    setJumpOpen(false);
                  }}
                  className={`w-full text-left px-2 py-1 truncate cursor-pointer ${idx === jumpCursor ? 'bg-[#000080] text-white' : 'hover:bg-[#DBEAFE]'}`}
                >
                  {t.artist} - {t.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ALT+3 ID3 TRACK INFO INSPECTOR */}
      {infoOpen && activeTrack && (
        <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-2 z-50">
          <div className="w-[310px] max-w-full bg-[#C0C0C0] text-black border-2 border-black shadow-2xl p-2 space-y-2 text-[10px]">
            <div className="px-1.5 py-0.5 bg-[#000080] text-white font-bold flex items-center justify-between">
              <span>Track Info / ID3 (Alt+3)</span>
              <button type="button" onClick={() => setInfoOpen(false)} className="px-1 bg-[#C0C0C0] text-black border border-black cursor-pointer">x</button>
            </div>
            <div className="bg-white border border-black p-2 space-y-1">
              <div><span className="font-bold">Title:</span> {activeTrack.title}</div>
              <div><span className="font-bold">Artist:</span> {activeTrack.artist}</div>
              <div><span className="font-bold">Album:</span> {activeTrack.album}</div>
              <div><span className="font-bold">Year:</span> {activeTrack.year || '—'}</div>
              <div><span className="font-bold">Source:</span> {activeTrack.source.toUpperCase()}</div>
              <div><span className="font-bold">Format:</span> {activeTrack.mimeType || 'audio/wav'} · {activeTrack.bitrateKbps ?? 128} kbps</div>
              <div><span className="font-bold">Size:</span> {formatBytes(activeTrack.fileSizeBytes)}</div>
              <div><span className="font-bold">Plays:</span> {activeTrack.playCount}</div>
              <div className="flex items-center gap-1 pt-1">
                <span className="font-bold">Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setTrackRating(activeTrack.id, star)}
                    className="cursor-pointer p-0.5"
                    aria-label={`Rate ${star} stars`}
                  >
                    <IconStar filled={activeTrack.rating >= star} />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setInfoOpen(false)} className="px-3 py-0.5 bg-[#D4D0C8] border border-black cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
