/**
 * Phase 5G-2B: Ground-Up 7-Generation `Windows Media Player` Masterpiece
 * - Wired 100% live to Persistent IndexedDB `localMediaLibrary.ts` (real PC multi-file
 *   uploads, ID3v1/v2 tags, .M3U/.PLS import, C:\Videos Movie Maker .webm & PC .mp4/.webm,
 *   E:\ iconic Microsoft tracks [PASSPORT/CANYON/CLOUDS/ONESTOP/XP_Welcome_Title/FLOURISH/TOWN],
 *   and Burned Optical F: Audio CD!)
 * - 7 unmistakably distinct historical interfaces:
 *   1. Win 1.0 / 3.1:  MPLAYER.EXE (16-bit gray beveled bar + tick-marked ruler)
 *   2. Win 95 / 98 SE: WMP 6.4 + 1-click switchable `CD Player` LED Green Track Matrix
 *   3. Win XP:         WMP 10 (metallic brushed silver + cobalt-blue chrome + round orb)
 *   4. Win Vista:      WMP 11 (obsidian Aero Glass + cyan-emerald orb + 3D Album Art + Tag Editor)
 *   5. Win 7:          WMP 12 (Crystal Aero Glass `Switch to Library` <-> floating `Now Playing`)
 *   6. Win 8 / 10:     Xbox Music (8) / Groove Music (10) + 1-click `WMP 12 Legacy` toggle
 *   7. Win 11:         Fluent 2 Mica Media Player (Light/Dark + Mini-Player + `WMP Legacy`)
 * - 4 Real Audio-Reactive 60fps FFT Visualizers:
 *   `Bars & Waves` (Fire Storm / Ocean Mist / Scope), `Battery`, `Alchemy`, `Ambience`
 * - Strictly preserves seamless background audio playback on minimize (pauses ONLY Canvas
 *   draw frames while minimized) and live SMTC MediaSession publishing.
 * - Zero Unicode emojis or dingbats — crisp inline SVGs only.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { useWindowManager } from '../../kernel/windowManager';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  ingestLocalMediaFiles,
  recordTrackPlay,
  updateTrackMetadata,
  useLocalMediaLibrary,
  type UnifiedMediaTrack,
} from '../../system/localMediaLibrary';
import {
  EQ_BAND_LABELS,
  EQ_PRESETS,
  clearMediaSession,
  createMediaDspChain,
  formatTimeMMSS,
  publishMediaSession,
  type EqPresetId,
  type MediaDspChain,
} from '../../system/mediaDspEngine';
import { resolveVfsMediaSource } from '../../system/mediaDspEngine';
import { getNode as vfsGetNode } from '../../system/vfsStore';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

type VizKind = 'bars' | 'battery' | 'alchemy' | 'ambience';
type BarsSub = 'fire' | 'ocean' | 'scope';
type WmpTab = 'nowplaying' | 'library' | 'videos' | 'playlists' | 'rip' | 'burn';

/* Crisp inline SVG icons (zero emojis/dingbats) */
const SvgPrev = ({ s = 13 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <rect x="2" y="3" width="2.2" height="10" />
    <polygon points="13.5,3 5,8 13.5,13" />
  </svg>
);
const SvgPlay = ({ s = 14 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <polygon points="4,2.2 13.5,8 4,13.8" />
  </svg>
);
const SvgPause = ({ s = 14 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <rect x="3.5" y="2.5" width="3.2" height="11" />
    <rect x="9.3" y="2.5" width="3.2" height="11" />
  </svg>
);
const SvgStop = ({ s = 12 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <rect x="3" y="3" width="10" height="10" rx="1" />
  </svg>
);
const SvgNext = ({ s = 13 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <polygon points="2.5,3 11,8 2.5,13" />
    <rect x="11.8" y="3" width="2.2" height="10" />
  </svg>
);
const SvgVol = ({ muted, s = 13 }: { muted: boolean; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <polygon points="2,6 5.5,6 9,3 9,13 5.5,10 2,10" fill="currentColor" stroke="none" />
    {muted ? (
      <path d="M11.2 5.8l3.6 4.4M14.8 5.8l-3.6 4.4" strokeLinecap="round" />
    ) : (
      <path d="M11.3 5.2a4 4 0 0 1 0 5.6M13.2 3.4a6.5 6.5 0 0 1 0 9.2" strokeLinecap="round" />
    )}
  </svg>
);
const SvgStar: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
    <polygon
      points="8,1.5 10,5.6 14.5,6.2 11.2,9.3 12,13.8 8,11.6 4,13.8 4.8,9.3 1.5,6.2 6,5.6"
      fill={filled ? '#FACC15' : 'none'}
      stroke={filled ? '#B45309' : '#94A3B8'}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);
const AlbumCover3D: React.FC<{ track: UnifiedMediaTrack; size?: number; accent?: string }> = ({
  track,
  size = 128,
  accent = '#0EA5E9',
}) => {
  const hue = (track.title.split('').reduce((a, c) => a + c.charCodeAt(0), 0) * 19) % 360;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="shrink-0 rounded-md shadow-2xl border border-white/25"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`wmp-art-${track.id.replace(/[^a-z0-9]/gi, '')}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={`hsl(${hue}, 78%, 52%)`} />
          <stop offset="55%" stopColor={`hsl(${(hue + 52) % 360}, 70%, 34%)`} />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill={`url(#wmp-art-${track.id.replace(/[^a-z0-9]/gi, '')})`} />
      <circle cx="60" cy="56" r="34" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
      <circle cx="60" cy="56" r="14" fill="#0F172A" stroke={accent} strokeWidth="2" />
      <circle cx="60" cy="56" r="4" fill="#FFFFFF" />
      <text x="60" y="106" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontFamily="Segoe UI, sans-serif" fontWeight="bold">
        {track.title.slice(0, 16)}
      </text>
    </svg>
  );
};

export const MediaPlayer: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const isMinimized = useWindowManager((s) => Boolean(s.windows.find((w) => w.id === windowId)?.minimized));
  const isMinimizedRef = useRef(isMinimized);
  isMinimizedRef.current = isMinimized;

  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);

  const lib = useLocalMediaLibrary();
  const safeProps = props ?? {};

  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dspRef = useRef<MediaDspChain | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const peaksRef = useRef<number[]>(Array(32).fill(0));
  const tickRef = useRef(0);

  const [activeId, setActiveId] = useState<string>(() =>
    era === '1.0' || era === '3.1' || era === '95'
      ? 'm-canyon-mid'
      : era === 'xp'
        ? 'm-xp-welcome-wma'
        : 'm-llama-intro',
  );
  const [playing, setPlaying] = useState(false);
  const [curTime, setCurTime] = useState(0);
  const [duration, setDuration] = useState(16);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5 | 2>(1);
  const [vol, setVol] = useState(85);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(true);
  const [dragOver, setDragOver] = useState(false);

  // Mode / Era UI states
  const [tab, setTab] = useState<WmpTab>('nowplaying');
  const [cdMode98, setCdMode98] = useState(false);
  const [legacyWmp12, setLegacyWmp12] = useState(false);
  const [win7LibraryView, setWin7LibraryView] = useState(false);
  const [miniMode, setMiniMode] = useState(false);
  const [vizKind, setVizKind] = useState<VizKind>(era === 'xp' ? 'battery' : 'alchemy');
  const [barsSub, setBarsSub] = useState<BarsSub>('fire');
  const [eqOpen, setEqOpen] = useState(false);
  const [eqPreset, setEqPreset] = useState<EqPresetId>('flat');
  const [bands, setBands] = useState<number[]>(() => Array(10).fill(0));
  const [tagEditorOpen, setTagEditorOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState({ title: '', artist: '', album: '', year: '', rating: 0 });
  const [statusMsg, setStatusMsg] = useState('');

  // Determine effective player generation
  const effectiveGen =
    legacyWmp12 && (era === '8' || era === '10' || era === '11')
      ? 'wmp12'
      : era === '1.0' || era === '3.1'
        ? 'mplayer31'
        : era === '95'
          ? 'wmp64'
          : era === 'xp'
            ? 'wmp10'
            : era === 'vista'
              ? 'wmp11'
              : era === '7'
                ? 'wmp12'
                : era === '8'
                  ? 'xbox8'
                  : era === '10'
                    ? 'groove10'
                    : 'fluent11';

  const isLightModern = (effectiveGen === 'groove10' || effectiveGen === 'fluent11') && darkMode !== 1;
  const tracks = lib.tracks;
  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === activeId) ?? tracks[0] ?? null,
    [tracks, activeId],
  );
  const activeIdx = tracks.findIndex((t) => t.id === activeTrack?.id);

  // Lazy DSP lifecycle (cleanup only on window unmount/close)
  useEffect(() => {
    const dsp = createMediaDspChain();
    dspRef.current = dsp;
    return () => {
      try {
        mediaRef.current?.pause();
      } catch {
        /* ignore */
      }
      dsp.dispose();
      dspRef.current = null;
      clearMediaSession('wmp');
    };
  }, []);

  // Auto-select authentic era track on era change when stopped
  useEffect(() => {
    if (playing) return;
    if (era === '1.0' || era === '3.1' || era === '95') {
      if (tracks.some((t) => t.id === 'm-canyon-mid')) setActiveId('m-canyon-mid');
    } else if (era === 'xp') {
      if (tracks.some((t) => t.id === 'm-xp-welcome-wma')) setActiveId('m-xp-welcome-wma');
    }
  }, [era, playing, tracks]);

  const playTrack = useCallback((track: UnifiedMediaTrack | undefined, autoPlay = true) => {
    if (!track || !mediaRef.current) return;
    setActiveId(track.id);
    mediaRef.current.src = track.url;
    mediaRef.current.playbackRate = speed;
    mediaRef.current.load();
    if (track.kind === 'audio') {
      dspRef.current?.connectElement(mediaRef.current);
    }
    if (autoPlay) {
      void mediaRef.current
        .play()
        .then(() => {
          setPlaying(true);
          recordTrackPlay(track.id);
        })
        .catch(() => setPlaying(false));
    }
  }, [speed]);

  const handleTogglePlay = useCallback(() => {
    const el = mediaRef.current;
    if (!el || !activeTrack) return;
    if (!el.src || el.src === window.location.href) {
      el.src = activeTrack.url;
      el.load();
    }
    if (activeTrack.kind === 'audio') {
      dspRef.current?.connectElement(el);
    }
    el.playbackRate = speed;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      void el
        .play()
        .then(() => {
          setPlaying(true);
          recordTrackPlay(activeTrack.id);
        })
        .catch(() => setPlaying(false));
    }
  }, [activeTrack, playing, speed]);

  const handleStop = useCallback(() => {
    const el = mediaRef.current;
    if (!el) return;
    el.pause();
    el.currentTime = 0;
    setCurTime(0);
    setPlaying(false);
  }, []);

  const handleNext = useCallback(() => {
    if (tracks.length === 0) return;
    const nextIdx = shuffle
      ? Math.floor(Math.random() * tracks.length)
      : (Math.max(0, activeIdx) + 1) % tracks.length;
    playTrack(tracks[nextIdx], true);
  }, [tracks, shuffle, activeIdx, playTrack]);

  const handlePrev = useCallback(() => {
    if (tracks.length === 0) return;
    const prevIdx = (Math.max(0, activeIdx) - 1 + tracks.length) % tracks.length;
    playTrack(tracks[prevIdx], true);
  }, [tracks, activeIdx, playTrack]);

  // Open incoming fileId prop cleanly
  const handledPropRef = useRef<string | null>(null);
  useEffect(() => {
    const fid = typeof safeProps.fileId === 'string' ? safeProps.fileId : null;
    if (!fid || handledPropRef.current === fid) return;
    const node = vfsGetNode(fid);
    if (!node) return;
    handledPropRef.current = fid;
    const match = tracks.find((t) => t.vfsId === fid || (node.content && node.content.includes(t.id.replace(/^m-/, ''))));
    if (match) {
      playTrack(match, true);
      return;
    }
    const res = resolveVfsMediaSource(node.content);
    if (res.url) {
      playTrack(
        {
          id: `ext-${fid}`,
          source: 'vfs',
          kind: res.kind === 'video' ? 'video' : 'audio',
          title: res.title ?? node.name,
          artist: 'Shared VFS',
          album: 'Shared VFS',
          year: '',
          durationSec: 0,
          url: res.url,
          vfsId: fid,
          addedAt: Date.now(),
          playCount: 0,
          rating: 0,
        },
        true,
      );
    }
  }, [safeProps.fileId, tracks, playTrack]);

  // Sync volume, mute, speed & publish SMTC state
  useEffect(() => {
    if (mediaRef.current) {
      mediaRef.current.volume = muted ? 0 : Math.max(0, Math.min(1, vol / 100));
      mediaRef.current.playbackRate = speed;
    }
    dspRef.current?.setPlayerVolume(muted ? 0 : vol / 100);
  }, [vol, muted, speed]);

  useEffect(() => {
    if (!activeTrack) return;
    publishMediaSession(
      {
        activePlayer: 'wmp',
        title: activeTrack.title,
        artist: activeTrack.artist,
        duration,
        currentTime: curTime,
        isPlaying: playing,
        hasVideo: activeTrack.kind === 'video',
      },
      { toggle: handleTogglePlay, next: handleNext, prev: handlePrev },
    );
  }, [activeTrack, duration, curTime, playing, handleTogglePlay, handleNext, handlePrev]);

  // 4 Real 60fps Audio-Reactive FFT Visualizers (pauses draw frames when minimized!)
  useEffect(() => {
    if (activeTrack?.kind === 'video') return;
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
      const freq = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
      if (freq && playing) analyser?.getByteFrequencyData(freq);
      const energy = freq ? freq.slice(0, 14).reduce((a, b) => a + b, 0) / (14 * 255) : playing ? 0.25 : 0.05;
      tickRef.current += playing ? 0.055 : 0.012;

      if (vizKind === 'alchemy') {
        ctx.fillStyle = 'rgba(2, 6, 18, 0.2)';
        ctx.fillRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h / 2;
        for (let i = 0; i < 5; i++) {
          const r = 18 + i * 16 + energy * 42 + Math.sin(tickRef.current * 1.4 + i) * 10;
          ctx.beginPath();
          ctx.strokeStyle = `hsla(${(tickRef.current * 42 + i * 58 + (effectiveGen === 'wmp10' ? 190 : 150)) % 360}, 92%, 62%, 0.72)`;
          ctx.lineWidth = 2.2;
          ctx.ellipse(
            cx + Math.cos(tickRef.current * 0.8 + i) * 26,
            cy + Math.sin(tickRef.current * 1.1 + i) * 14,
            r * 1.5,
            r * 0.58,
            tickRef.current * 0.35 + i * 0.3,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
        return;
      }

      if (vizKind === 'battery') {
        ctx.fillStyle = 'rgba(4, 9, 20, 0.28)';
        ctx.fillRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h / 2;
        const spokes = 28;
        for (let i = 0; i < spokes; i++) {
          const ang = (i / spokes) * Math.PI * 2 + tickRef.current * 0.5;
          const v = freq && playing ? freq[(i * 2) % freq.length] / 255 : 0.1 + 0.05 * Math.sin(tickRef.current + i);
          const r0 = 24 + energy * 24;
          const r1 = r0 + 18 + v * 68;
          ctx.strokeStyle = `hsla(${(175 + i * 6 + tickRef.current * 24) % 360}, 95%, 62%, 0.85)`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
          ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + energy * 16, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.fill();
        return;
      }

      if (vizKind === 'ambience') {
        ctx.fillStyle = 'rgba(5, 10, 22, 0.16)';
        ctx.fillRect(0, 0, w, h);
        for (let band = 0; band < 4; band++) {
          ctx.beginPath();
          ctx.strokeStyle = `hsla(${(tickRef.current * 28 + band * 55 + 180) % 360}, 85%, 64%, 0.65)`;
          ctx.lineWidth = 3;
          for (let x = 0; x <= w; x += 12) {
            const y =
              h / 2 +
              Math.sin(x * 0.014 + tickRef.current * (1 + band * 0.2) + band) * (20 + energy * 55) +
              (band - 1.5) * 18;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        return;
      }

      // Bars & Waves (Fire Storm / Ocean Mist / Scope)
      ctx.fillStyle = '#04070D';
      ctx.fillRect(0, 0, w, h);
      if (barsSub === 'scope') {
        const wave = analyser ? new Uint8Array(analyser.fftSize) : null;
        if (wave && playing) analyser?.getByteTimeDomainData(wave);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const len = wave ? wave.length : 128;
        for (let i = 0; i < len; i++) {
          const val = wave && playing ? wave[i] / 128 - 1 : 0;
          const x = (i / (len - 1)) * w;
          const y = h / 2 + val * (h * 0.42);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        return;
      }

      const barCount = 30;
      const bw = Math.max(4, Math.floor(w / barCount) - 3);
      for (let i = 0; i < barCount; i++) {
        const raw = freq && playing ? freq[Math.floor((i / barCount) * 56)] / 255 : 0;
        const barH = Math.max(2, Math.round(raw * (h - 14)));
        if (barH >= peaksRef.current[i]) peaksRef.current[i] = barH;
        else peaksRef.current[i] = Math.max(2, peaksRef.current[i] - 0.8);
        const x = i * (bw + 3) + 4;
        const grad = ctx.createLinearGradient(0, h, 0, h - barH);
        if (barsSub === 'fire') {
          grad.addColorStop(0, '#FACC15');
          grad.addColorStop(0.55, '#F97316');
          grad.addColorStop(1, '#DC2626');
        } else {
          grad.addColorStop(0, '#0EA5E9');
          grad.addColorStop(0.55, '#2DD4BF');
          grad.addColorStop(1, '#E0F2FE');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x, h - barH - 4, bw, barH);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x, h - Math.round(peaksRef.current[i]) - 6, bw, 2.5);
      }
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [vizKind, barsSub, playing, activeTrack?.kind, effectiveGen]);

  const handleImportFiles = async (files: FileList | File[]) => {
    const imported = await ingestLocalMediaFiles(files);
    if (imported.length === 0) return;
    playTrack(imported[0], true);
    setStatusMsg(`Added ${imported.length} file(s) to IndexedDB`);
    emitOsNotification({
      title: 'Media Library Updated',
      body: `Imported ${imported.length} local file(s) (${lib.storageMode.toUpperCase()})`,
      appName: 'Media Player',
      iconKind: 'system',
    });
  };

  const openTagEditor = () => {
    if (!activeTrack) return;
    setTagDraft({
      title: activeTrack.title,
      artist: activeTrack.artist,
      album: activeTrack.album,
      year: activeTrack.year,
      rating: activeTrack.rating,
    });
    setTagEditorOpen(true);
  };

  const saveTagEditor = async () => {
    if (!activeTrack) return;
    await updateTrackMetadata(activeTrack.id, tagDraft);
    setTagEditorOpen(false);
    setStatusMsg(`Updated ID3/WMA tags for ${tagDraft.title}`);
  };

  const seekTo = (ratio: number) => {
    if (!mediaRef.current || duration <= 0) return;
    const target = Math.max(0, Math.min(duration, ratio * duration));
    mediaRef.current.currentTime = target;
    setCurTime(target);
  };

  const progressPct = duration > 0 ? Math.min(100, (curTime / duration) * 100) : 0;

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) void el.requestFullscreen?.().catch(() => {});
    else void document.exitFullscreen?.().catch(() => {});
  };

  const applyEqPreset = (id: EqPresetId) => {
    setEqPreset(id);
    const p = EQ_PRESETS[id];
    setBands([...p.bands]);
    dspRef.current?.setAllBands(p.bands, p.preamp);
  };

  const cycleViz = () => {
    setVizKind((v) => (v === 'alchemy' ? 'battery' : v === 'battery' ? 'bars' : v === 'bars' ? 'ambience' : 'alchemy'));
  };

  // Shared media viewport (renders real <video> or live 60fps FFT <canvas>)
  const renderViewport = (compact = false) => (
    <div className="relative flex-1 min-h-[140px] w-full bg-[#04070D] overflow-hidden flex items-center justify-center">
      {activeTrack?.kind === 'video' ? (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          className="w-full h-full object-contain bg-black"
          onTimeUpdate={(e) => setCurTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 12)}
          onEnded={() => (repeat ? handleNext() : setPlaying(false))}
        />
      ) : (
        <>
          <audio
            ref={mediaRef as React.RefObject<HTMLAudioElement>}
            className="hidden"
            onTimeUpdate={(e) => setCurTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 12)}
            onEnded={() => (repeat || shuffle || activeIdx < tracks.length - 1 ? handleNext() : setPlaying(false))}
          />
          <canvas
            ref={canvasRef}
            width={640}
            height={320}
            onClick={cycleViz}
            title="Click to cycle: Alchemy / Battery / Bars & Waves / Ambience"
            className="w-full h-full cursor-pointer block"
          />
          {effectiveGen === 'wmp11' && activeTrack && !compact && (
            <div className="absolute left-4 top-4 flex items-center gap-3 pointer-events-none bg-black/45 backdrop-blur-sm p-2 rounded-lg border border-white/15">
              <AlbumCover3D track={activeTrack} size={76} accent="#22D3EE" />
              <div className="text-white text-xs space-y-0.5 max-w-[200px]">
                <div className="font-bold truncate">{activeTrack.title}</div>
                <div className="text-cyan-200/85 truncate text-[11px]">{activeTrack.artist}</div>
                <div className="text-[10px] text-white/60 truncate">{activeTrack.album}</div>
              </div>
            </div>
          )}
        </>
      )}
      {!compact && (
        <div className="absolute top-2 right-2 flex items-center gap-1 text-[9.5px]">
          <button
            type="button"
            onClick={cycleViz}
            className="px-2 py-0.5 rounded bg-black/60 text-white border border-white/25 hover:bg-white/20 cursor-pointer"
          >
            {vizKind === 'bars' ? `Bars: ${barsSub}` : vizKind.toUpperCase()}
          </button>
          {vizKind === 'bars' && (
            <button
              type="button"
              onClick={() => setBarsSub((s) => (s === 'fire' ? 'ocean' : s === 'ocean' ? 'scope' : 'fire'))}
              className="px-1.5 py-0.5 rounded bg-black/60 text-sky-200 border border-white/25 cursor-pointer"
            >
              Mode
            </button>
          )}
        </div>
      )}
    </div>
  );

  const visibleTracks = useMemo(() => {
    if (tab === 'videos') return tracks.filter((t) => t.kind === 'video');
    return tracks;
  }, [tracks, tab]);

  const sharedOverlays = (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,video/*,.mp3,.wav,.ogg,.flac,.m4a,.mp4,.webm"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void handleImportFiles(e.target.files);
          e.target.value = '';
        }}
      />
      {eqOpen && (
        <div className="absolute right-2 bottom-16 w-[300px] max-w-[94%] bg-[#111827]/95 text-white border border-white/25 rounded-md shadow-2xl p-2.5 z-40 text-[10px]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-bold">10-Band Graphic Equalizer</span>
            <div className="flex items-center gap-1">
              <select
                value={eqPreset}
                onChange={(e) => applyEqPreset(e.target.value as EqPresetId)}
                className="bg-black border border-white/25 px-1 py-0.5 text-[9.5px]"
              >
                {(Object.keys(EQ_PRESETS) as EqPresetId[]).map((id) => (
                  <option key={id} value={id}>{EQ_PRESETS[id].label}</option>
                ))}
              </select>
              <button type="button" onClick={() => setEqOpen(false)} className="px-1.5 border border-white/25 cursor-pointer">x</button>
            </div>
          </div>
          <div className="grid grid-cols-10 gap-1 items-end text-center text-[8px]">
            {bands.map((g, i) => (
              <label key={EQ_BAND_LABELS[i]} className="flex flex-col items-center gap-0.5">
                <input
                  type="range"
                  min={-12}
                  max={12}
                  value={g}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setBands((prev) => prev.map((x, idx) => (idx === i ? v : x)));
                    dspRef.current?.setBandGain(i, v);
                  }}
                  className="w-4 h-16 cursor-pointer accent-sky-400"
                  style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                />
                <span>{EQ_BAND_LABELS[i]}</span>
              </label>
            ))}
          </div>
        </div>
      )}
      {tagEditorOpen && activeTrack && (
        <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-2 z-50">
          <div className="w-[340px] max-w-full bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl p-3 space-y-2 text-[11px]">
            <div className="font-bold text-[#003399] flex items-center justify-between border-b border-slate-400 pb-1">
              <span>Advanced Tag Editor</span>
              <button type="button" onClick={() => setTagEditorOpen(false)} className="px-1.5 bg-[#C0C0C0] border border-black cursor-pointer">x</button>
            </div>
            {(['title', 'artist', 'album', 'year'] as const).map((field) => (
              <label key={field} className="grid grid-cols-[64px_1fr] items-center gap-2">
                <span className="font-bold capitalize">{field}:</span>
                <input
                  value={tagDraft[field]}
                  onChange={(e) => setTagDraft((d) => ({ ...d, [field]: e.target.value }))}
                  className="bg-white border border-slate-600 px-1.5 py-0.5 select-text"
                />
              </label>
            ))}
            <div className="flex items-center gap-2">
              <span className="font-bold w-[64px]">Rating:</span>
              {[1, 2, 3, 4, 5].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTagDraft((d) => ({ ...d, rating: st }))}
                  className="cursor-pointer"
                >
                  <SvgStar filled={tagDraft.rating >= st} />
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setTagEditorOpen(false)} className="px-3 py-0.5 bg-[#C0C0C0] border border-black cursor-pointer">Cancel</button>
              <button type="button" onClick={() => void saveTagEditor()} className="px-3 py-0.5 bg-[#0054E3] text-white border border-black font-bold cursor-pointer">Save Tags</button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  // Common root drag-and-drop wrapper props
  const rootDndProps = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(true);
    },
    onDragLeave: () => setDragOver(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files?.length) void handleImportFiles(e.dataTransfer.files);
    },
  };

  /* 1. WINDOWS 1.0 / 3.1 — MPLAYER.EXE (16-bit beveled bar) */
  if (effectiveGen === 'mplayer31') {
    return (
      <div
        ref={containerRef}
        data-testid="mediaplayer-mplayer31"
        dir="ltr"
        className="h-full w-full flex flex-col bg-[#C0C0C0] text-black text-xs select-none relative"
        {...rootDndProps}
      >
        <div className="px-2 py-0.5 bg-white border-b border-black flex gap-3 text-[11px] shrink-0">
          <button type="button" onClick={() => fileInputRef.current?.click()} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">File</button>
          <button type="button" onClick={openTagEditor} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">Edit</button>
          <span className="opacity-70">Device</span>
          <span className="opacity-70">Scale</span>
          <span className="ml-auto font-mono text-[10px]">MPLAYER.EXE</span>
        </div>
        {renderViewport(true)}
        <div className="p-2 bg-[#C0C0C0] border-t-2 border-white space-y-2 shrink-0">
          <div className="space-y-1">
            <div className="flex justify-between font-mono text-[10px]">
              <span>{activeTrack?.title ?? 'CANYON.MID'}</span>
              <span>{formatTimeMMSS(curTime)} / {formatTimeMMSS(duration)}</span>
            </div>
            <div className="relative h-4 bg-white border border-black cursor-pointer" onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              seekTo((e.clientX - r.left) / r.width);
            }}>
              <div className="h-full bg-[#000080]" style={{ width: `${progressPct}%` }} />
              <div className="absolute inset-0 flex justify-between px-1 pointer-events-none">
                {Array.from({ length: 12 }, (_, i) => <span key={i} className="w-px h-2 bg-black/50 self-end" />)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            {[
              { fn: handleTogglePlay, icon: playing ? <SvgPause /> : <SvgPlay />, label: 'Play' },
              { fn: handleStop, icon: <SvgStop />, label: 'Stop' },
              { fn: handlePrev, icon: <SvgPrev />, label: 'Prev' },
              { fn: handleNext, icon: <SvgNext />, label: 'Next' },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                title={b.label}
                onClick={b.fn}
                className="w-8 h-7 flex items-center justify-center bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"
              >
                {b.icon}
              </button>
            ))}
            <select
              value={activeTrack?.id ?? ''}
              onChange={(e) => playTrack(tracks.find((t) => t.id === e.target.value), true)}
              className="flex-1 min-w-[140px] bg-white border border-black px-1.5 py-1 text-[11px] font-mono"
            >
              {tracks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </div>
        </div>
        {sharedOverlays}
      </div>
    );
  }

  /* 2. WINDOWS 95 / 98 SE — WMP 6.4 + SWITCHABLE CD PLAYER LED MATRIX */
  if (effectiveGen === 'wmp64') {
    return (
      <div
        ref={containerRef}
        data-testid="mediaplayer-wmp64"
        dir="ltr"
        className="h-full w-full flex flex-col bg-[#C0C0C0] text-black text-xs select-none relative"
        {...rootDndProps}
      >
        <div className="px-2 py-0.5 bg-[#D4D0C8] border-b border-[#808080] flex items-center gap-3 text-[11px] shrink-0">
          <button type="button" onClick={() => fileInputRef.current?.click()} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">File</button>
          <button type="button" onClick={openTagEditor} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">Clip</button>
          <button type="button" onClick={() => setEqOpen((v) => !v)} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">EQ</button>
          <button
            type="button"
            onClick={() => setCdMode98((v) => !v)}
            className="ml-auto px-2 py-0.5 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold text-[10px] cursor-pointer"
          >
            {cdMode98 ? 'Switch to WMP 6.4' : 'CD Player Mode'}
          </button>
        </div>

        {cdMode98 ? (
          <div className="flex-1 p-3 flex flex-col gap-3 bg-[#C0C0C0]">
            <div className="flex gap-3 items-stretch">
              <div className="flex-1 bg-black border-2 border-t-[#404040] border-l-[#404040] border-r-white border-b-white p-3 font-mono text-[#39FF14] flex flex-col justify-between">
                <div className="text-3xl font-black tracking-widest">
                  [{String(Math.max(1, activeIdx + 1)).padStart(2, '0')}] {formatTimeMMSS(curTime)}
                </div>
                <div className="text-xs truncate">{activeTrack?.artist} - {activeTrack?.title}</div>
              </div>
              <div className="grid grid-cols-3 gap-1 w-32">
                {tracks.slice(0, 12).map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => playTrack(t, true)}
                    className={`py-1 font-mono text-[10px] font-bold border cursor-pointer ${
                      t.id === activeTrack?.id ? 'bg-[#000080] text-white border-black' : 'bg-[#D4D0C8] border-black'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={handlePrev} className="px-3 py-1.5 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"><SvgPrev /></button>
              <button type="button" onClick={handleTogglePlay} className="px-4 py-1.5 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer">{playing ? <SvgPause /> : <SvgPlay />}</button>
              <button type="button" onClick={handleStop} className="px-3 py-1.5 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"><SvgStop /></button>
              <button type="button" onClick={handleNext} className="px-3 py-1.5 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"><SvgNext /></button>
            </div>
          </div>
        ) : (
          <>
            {renderViewport()}
            <div className="p-2 bg-[#C0C0C0] border-t-2 border-white space-y-1.5 shrink-0">
              <div className="h-2.5 bg-white border border-[#404040] cursor-pointer" onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                seekTo((e.clientX - r.left) / r.width);
              }}>
                <div className="h-full bg-[#000080]" style={{ width: `${progressPct}%` }} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button type="button" onClick={handleTogglePlay} className="w-7 h-6 flex items-center justify-center bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer">{playing ? <SvgPause /> : <SvgPlay />}</button>
                  <button type="button" onClick={handleStop} className="w-7 h-6 flex items-center justify-center bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"><SvgStop /></button>
                  <button type="button" onClick={handlePrev} className="w-7 h-6 flex items-center justify-center bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"><SvgPrev /></button>
                  <button type="button" onClick={handleNext} className="w-7 h-6 flex items-center justify-center bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"><SvgNext /></button>
                </div>
                <span className="font-mono text-[10px] truncate">{activeTrack?.title} ({formatTimeMMSS(curTime)} / {formatTimeMMSS(duration)})</span>
                <label className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => setMuted((m) => !m)} className="cursor-pointer"><SvgVol muted={muted} /></button>
                  <input type="range" min={0} max={100} value={vol} onChange={(e) => setVol(Number(e.target.value))} className="w-16" />
                </label>
              </div>
            </div>
          </>
        )}
        {sharedOverlays}
      </div>
    );
  }

  /* 3. WINDOWS XP — WMP 10 (Metallic Brushed Silver + Cobalt-Blue Chrome) */
  if (effectiveGen === 'wmp10') {
    return (
      <div
        ref={containerRef}
        data-testid="mediaplayer-wmp10"
        dir="ltr"
        className="h-full w-full flex flex-col select-none relative overflow-hidden"
        style={{ background: 'linear-gradient(180deg, #E2E8F0 0%, #94A3B8 100%)', color: '#0F172A' }}
        {...rootDndProps}
      >
        <div
          className="px-2 py-1 flex items-center gap-1 shrink-0 border-b border-[#1E3A8A]"
          style={{ background: 'linear-gradient(180deg, #4B7DD8 0%, #1E42A8 100%)' }}
        >
          {(['nowplaying', 'library', 'rip', 'burn'] as WmpTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-0.5 rounded-t text-[11px] font-semibold capitalize cursor-pointer ${
                tab === t ? 'bg-[#E2E8F0] text-[#0F172A]' : 'text-white/90 hover:bg-white/15'
              }`}
            >
              {t === 'nowplaying' ? 'Now Playing' : t}
            </button>
          ))}
          <button type="button" onClick={() => fileInputRef.current?.click()} className="ml-auto px-2 py-0.5 rounded bg-white/15 text-white text-[10px] hover:bg-white/25 cursor-pointer">+ Add Files</button>
        </div>

        <div className="flex-1 min-h-0 flex">
          <div className="flex-1 min-w-0 flex flex-col">
            {tab === 'nowplaying' ? renderViewport() : (
              <div className="flex-1 overflow-y-auto bg-[#F8FAFC] p-2 divide-y divide-slate-200 text-[11px]">
                {visibleTracks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => { playTrack(t, true); setTab('nowplaying'); }}
                    className={`w-full px-2 py-1.5 flex items-center justify-between text-left cursor-pointer ${
                      t.id === activeTrack?.id ? 'bg-[#DBEAFE] font-bold text-[#1E3A8A]' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">{t.title} — {t.artist}</span>
                    <span className="text-[10px] opacity-65 shrink-0">{t.kind.toUpperCase()}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {tab === 'nowplaying' && (
            <div className="w-[185px] shrink-0 bg-[#10182C] text-sky-100 border-l border-[#3B82F6]/40 overflow-y-auto p-1.5 space-y-0.5 text-[10px]">
              <div className="font-bold text-sky-300 px-1 pb-1 border-b border-white/10">Now Playing ({tracks.length})</div>
              {tracks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onDoubleClick={() => playTrack(t, true)}
                  onClick={() => playTrack(t, true)}
                  className={`w-full text-left px-1.5 py-1 rounded truncate cursor-pointer ${
                    t.id === activeTrack?.id ? 'bg-[#2563EB] text-white font-bold' : 'hover:bg-white/10'
                  }`}
                >
                  {t.title}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sculpted Cobalt Transport Deck */}
        <div
          className="px-3 py-2 flex items-center gap-3 shrink-0 border-t border-white/70"
          style={{ background: 'linear-gradient(180deg, #CBD5E1 0%, #64748B 100%)' }}
        >
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={handlePrev} className="w-7 h-7 rounded-full bg-slate-200 border border-slate-600 flex items-center justify-center cursor-pointer"><SvgPrev s={11} /></button>
            <button
              type="button"
              onClick={handleTogglePlay}
              className="w-10 h-10 rounded-full text-white border-2 border-white flex items-center justify-center shadow-lg cursor-pointer"
              style={{ background: 'radial-gradient(circle at 35% 30%, #60A5FA, #1D4ED8 65%, #1E3A8A)' }}
            >
              {playing ? <SvgPause s={16} /> : <SvgPlay s={16} />}
            </button>
            <button type="button" onClick={handleStop} className="w-7 h-7 rounded-full bg-slate-200 border border-slate-600 flex items-center justify-center cursor-pointer"><SvgStop s={10} /></button>
            <button type="button" onClick={handleNext} className="w-7 h-7 rounded-full bg-slate-200 border border-slate-600 flex items-center justify-center cursor-pointer"><SvgNext s={11} /></button>
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="h-2 rounded-full bg-[#0F172A] overflow-hidden cursor-pointer" onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              seekTo((e.clientX - r.left) / r.width);
            }}>
              <div className="h-full bg-gradient-to-r from-[#22C55E] to-[#38BDF8]" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-[#0F172A]">
              <span className="truncate">{activeTrack?.title}</span>
              <span>{formatTimeMMSS(curTime)} / {formatTimeMMSS(duration)}</span>
            </div>
          </div>
          <button type="button" onClick={() => setEqOpen((v) => !v)} className="px-2 py-1 rounded bg-white/75 border border-slate-600 text-[10px] font-bold cursor-pointer">EQ</button>
          <input type="range" min={0} max={100} value={vol} onChange={(e) => setVol(Number(e.target.value))} className="w-16 accent-[#1D4ED8]" />
        </div>
        {sharedOverlays}
      </div>
    );
  }

  /* 4. WINDOWS VISTA — WMP 11 (Obsidian Aero Glass + Cyan-Emerald Orb + Tag Editor) */
  if (effectiveGen === 'wmp11') {
    return (
      <div
        ref={containerRef}
        data-testid="mediaplayer-wmp11"
        dir="ltr"
        className="h-full w-full flex flex-col bg-[#0A0F18] text-white select-none relative overflow-hidden"
        {...rootDndProps}
      >
        <div
          className="px-3 py-1.5 flex items-center gap-2 shrink-0 border-b border-cyan-400/30"
          style={{ background: 'linear-gradient(180deg, rgba(45,55,72,0.92), rgba(15,23,42,0.95))' }}
        >
          {(['nowplaying', 'library', 'rip', 'burn'] as WmpTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-0.5 rounded-full text-[11px] font-semibold capitalize cursor-pointer ${
                tab === t ? 'bg-cyan-500/30 text-cyan-200 border border-cyan-400/50' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t === 'nowplaying' ? 'Now Playing' : t}
            </button>
          ))}
          <button
            type="button"
            onClick={openTagEditor}
            className="ml-auto px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-cyan-500/30 border border-white/20 text-[10px] cursor-pointer"
          >
            Advanced Tag Editor
          </button>
          <button type="button" onClick={() => fileInputRef.current?.click()} className="px-2 py-0.5 rounded-full bg-white/10 border border-white/20 text-[10px] cursor-pointer">+ PC</button>
        </div>

        {tab === 'nowplaying' ? renderViewport() : (
          <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-[#0F172A]">
            {visibleTracks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { playTrack(t, true); setTab('nowplaying'); }}
                className={`p-2 rounded-lg border text-left space-y-1.5 cursor-pointer ${
                  t.id === activeTrack?.id ? 'bg-cyan-500/20 border-cyan-400' : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <AlbumCover3D track={t} size={74} accent="#22D3EE" />
                <div className="text-[11px] font-bold truncate">{t.title}</div>
                <div className="text-[10px] text-slate-400 truncate">{t.artist}</div>
              </button>
            ))}
          </div>
        )}

        {/* Obsidian Glossy Cyan-Emerald Dock */}
        <div
          className="px-3 py-2 flex flex-col gap-1.5 shrink-0 border-t border-cyan-400/25"
          style={{ background: 'linear-gradient(180deg, rgba(15,23,42,0.94), rgba(2,6,23,0.98))' }}
        >
          <div className="h-1.5 rounded-full bg-white/15 overflow-hidden cursor-pointer" onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            seekTo((e.clientX - r.left) / r.width);
          }}>
            <div className="h-full bg-gradient-to-r from-[#06B6D4] to-[#10B981]" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button type="button" onClick={() => setShuffle((v) => !v)} className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer ${shuffle ? 'bg-cyan-500/40 text-cyan-200' : 'text-slate-400'}`}>SHF</button>
              <button type="button" onClick={handleStop} className="p-1.5 text-slate-200 hover:text-white cursor-pointer"><SvgStop /></button>
              <button type="button" onClick={handlePrev} className="p-1.5 text-slate-200 hover:text-white cursor-pointer"><SvgPrev /></button>
              <button
                type="button"
                onClick={handleTogglePlay}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white border border-cyan-200/80 shadow-[0_0_16px_rgba(6,182,212,0.6)] cursor-pointer"
                style={{ background: 'radial-gradient(circle at 35% 30%, #67E8F9, #0891B2 60%, #0F766E)' }}
              >
                {playing ? <SvgPause s={16} /> : <SvgPlay s={16} />}
              </button>
              <button type="button" onClick={handleNext} className="p-1.5 text-slate-200 hover:text-white cursor-pointer"><SvgNext /></button>
              <button type="button" onClick={() => setRepeat((v) => !v)} className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer ${repeat ? 'bg-emerald-500/40 text-emerald-200' : 'text-slate-400'}`}>REP</button>
            </div>
            <div className="text-[10.5px] font-mono text-cyan-200 truncate hidden sm:block">
              {activeTrack?.title} · {formatTimeMMSS(curTime)} / {formatTimeMMSS(duration)}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={() => setEqOpen((v) => !v)} className="px-2 py-0.5 rounded bg-white/10 text-[10px] cursor-pointer">EQ</button>
              <button type="button" onClick={() => setMuted((m) => !m)} className="cursor-pointer"><SvgVol muted={muted} /></button>
              <input type="range" min={0} max={100} value={vol} onChange={(e) => setVol(Number(e.target.value))} className="w-16 accent-cyan-400" />
            </div>
          </div>
        </div>
        {sharedOverlays}
      </div>
    );
  }

  /* 5. WINDOWS 7 — WMP 12 (Crystal Aero Glass `Switch to Library` <-> floating `Now Playing`) */
  if (effectiveGen === 'wmp12') {
    return (
      <div
        ref={containerRef}
        data-testid="mediaplayer-wmp12"
        dir="ltr"
        className="h-full w-full flex flex-col select-none relative overflow-hidden"
        style={{ background: win7LibraryView ? '#EDF4FA' : '#050914', color: win7LibraryView ? '#1E293B' : '#FFFFFF' }}
        {...rootDndProps}
      >
        <div
          className="px-3 py-1 flex items-center justify-between gap-2 shrink-0 border-b"
          style={{
            background: win7LibraryView
              ? 'linear-gradient(180deg, #F5FAFF 0%, #D9E8F6 100%)'
              : 'rgba(15, 23, 42, 0.72)',
            borderColor: win7LibraryView ? '#93B4D7' : 'rgba(255,255,255,0.16)',
          }}
        >
          <div className="flex items-center gap-2 text-[11px] font-semibold">
            <span>Windows Media Player 12</span>
            {legacyWmp12 && (
              <button
                type="button"
                onClick={() => setLegacyWmp12(false)}
                className="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px] cursor-pointer"
              >
                Back to Modern Player
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`px-2 py-0.5 rounded border text-[10px] cursor-pointer ${win7LibraryView ? 'bg-white border-sky-300' : 'bg-white/10 border-white/25 text-white'}`}
            >
              + Add Files
            </button>
            <button
              type="button"
              onClick={() => setWin7LibraryView((v) => !v)}
              className={`px-2.5 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                win7LibraryView ? 'bg-sky-600 text-white border-sky-700' : 'bg-white/15 text-white border-white/30'
              }`}
            >
              {win7LibraryView ? 'Now Playing' : 'Switch to Library'}
            </button>
          </div>
        </div>

        {win7LibraryView ? (
          <div className="flex-1 min-h-0 flex">
            <div className="w-[140px] shrink-0 bg-[#E3EEF8] border-r border-[#B8CEE4] p-2 text-[11px] space-y-1">
              <div className="font-bold text-[#0F4C81] pb-1">Library</div>
              {(['library', 'videos', 'playlists'] as WmpTab[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`w-full text-left px-2 py-1 rounded capitalize cursor-pointer ${tab === t ? 'bg-[#C4DDF4] font-semibold' : 'hover:bg-white/60'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-2 bg-white text-[11px]">
              <table className="w-full text-left border-collapse">
                <thead className="border-b border-slate-300 text-slate-600">
                  <tr>
                    <th className="py-1 px-2">Title</th>
                    <th className="py-1 px-2">Artist</th>
                    <th className="py-1 px-2">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleTracks.map((t) => (
                    <tr
                      key={t.id}
                      onDoubleClick={() => { playTrack(t, true); setWin7LibraryView(false); }}
                      onClick={() => playTrack(t, true)}
                      className={`cursor-pointer border-b border-slate-100 ${t.id === activeTrack?.id ? 'bg-sky-100 font-semibold' : 'hover:bg-slate-50'}`}
                    >
                      <td className="py-1.5 px-2">{t.title}</td>
                      <td className="py-1.5 px-2 text-slate-600">{t.artist}</td>
                      <td className="py-1.5 px-2 uppercase text-[10px] text-slate-500">{t.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex relative">
            {renderViewport()}
            {/* Translucent Floating Aero Glass Transport Bar */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[92%] max-w-[460px] rounded-full px-4 py-2 backdrop-blur-xl bg-sky-950/60 border border-sky-200/40 shadow-2xl flex items-center gap-3 text-white">
              <button type="button" onClick={handlePrev} className="p-1 hover:text-sky-300 cursor-pointer"><SvgPrev /></button>
              <button
                type="button"
                onClick={handleTogglePlay}
                className="w-9 h-9 rounded-full flex items-center justify-center border border-white/80 cursor-pointer"
                style={{ background: 'radial-gradient(circle at 35% 30%, #7DD3FC, #0284C7 65%, #0369A1)' }}
              >
                {playing ? <SvgPause /> : <SvgPlay />}
              </button>
              <button type="button" onClick={handleNext} className="p-1 hover:text-sky-300 cursor-pointer"><SvgNext /></button>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="h-1.5 rounded-full bg-white/20 overflow-hidden cursor-pointer" onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  seekTo((e.clientX - r.left) / r.width);
                }}>
                  <div className="h-full bg-sky-300" style={{ width: `${progressPct}%` }} />
                </div>
                <div className="flex justify-between text-[9.5px] opacity-90">
                  <span className="truncate">{activeTrack?.title}</span>
                  <span>{formatTimeMMSS(curTime)}</span>
                </div>
              </div>
              <button type="button" onClick={() => setMuted((m) => !m)} className="cursor-pointer"><SvgVol muted={muted} /></button>
            </div>
          </div>
        )}
        {sharedOverlays}
      </div>
    );
  }

  /* 6. WINDOWS 8/8.1 (XBOX MUSIC) & WINDOWS 10 (GROOVE MUSIC) */
  if (effectiveGen === 'xbox8' || effectiveGen === 'groove10') {
    const isXbox = effectiveGen === 'xbox8';
    const accent = isXbox ? '#107C10' : '#0078D7';
    return (
      <div
        ref={containerRef}
        data-testid={isXbox ? 'mediaplayer-xbox8' : 'mediaplayer-groove10'}
        dir="ltr"
        className="h-full w-full flex flex-col select-none relative overflow-hidden"
        style={{
          background: isLightModern ? '#F3F4F6' : '#121212',
          color: isLightModern ? '#111827' : '#FFFFFF',
        }}
        {...rootDndProps}
      >
        <div className="flex-1 min-h-0 flex">
          <div className={`w-[175px] shrink-0 p-3 flex flex-col gap-1.5 border-r ${isLightModern ? 'bg-white border-slate-200' : 'bg-[#1A1A1A] border-white/10'}`}>
            <div className="text-base font-light tracking-tight pb-2" style={{ color: accent }}>
              {isXbox ? 'Xbox Music' : 'Groove Music'}
            </div>
            {([
              ['nowplaying', 'Now Playing'],
              ['library', 'My Music'],
              ['videos', 'Videos'],
              ['playlists', 'Playlists'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`w-full text-left px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  tab === id ? 'text-white' : 'hover:bg-current/10'
                }`}
                style={{ background: tab === id ? accent : undefined }}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 px-2.5 py-1.5 text-[11px] border border-current/25 hover:bg-current/10 cursor-pointer text-left"
            >
              + Add PC Files
            </button>
            <button
              type="button"
              onClick={() => setLegacyWmp12(true)}
              className="mt-auto px-2.5 py-1.5 text-[10.5px] border border-current/25 hover:bg-current/10 cursor-pointer text-left"
            >
              WMP 12 Legacy
            </button>
          </div>
          <div className="flex-1 min-w-0 flex flex-col">
            {tab === 'nowplaying' ? renderViewport() : (
              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {visibleTracks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => { playTrack(t, true); setTab('nowplaying'); }}
                    className={`p-2 text-left border cursor-pointer transition-transform hover:scale-[1.02] ${
                      t.id === activeTrack?.id ? 'border-2' : 'border-current/15'
                    }`}
                    style={{ borderColor: t.id === activeTrack?.id ? accent : undefined }}
                  >
                    <AlbumCover3D track={t} size={96} accent={accent} />
                    <div className="text-xs font-semibold truncate mt-1.5">{t.title}</div>
                    <div className="text-[10px] opacity-65 truncate">{t.artist}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div
          className="px-4 py-2.5 flex items-center justify-between gap-3 shrink-0 text-white"
          style={{ background: isXbox ? '#107C10' : '#005A9E' }}
        >
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold truncate">{activeTrack?.title}</div>
            <div className="text-[10px] opacity-85 truncate">{activeTrack?.artist} · {formatTimeMMSS(curTime)} / {formatTimeMMSS(duration)}</div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={handlePrev} className="p-1.5 hover:bg-white/15 cursor-pointer"><SvgPrev /></button>
            <button type="button" onClick={handleTogglePlay} className="w-9 h-9 border border-white flex items-center justify-center hover:bg-white/15 cursor-pointer">{playing ? <SvgPause /> : <SvgPlay />}</button>
            <button type="button" onClick={handleNext} className="p-1.5 hover:bg-white/15 cursor-pointer"><SvgNext /></button>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => setEqOpen((v) => !v)} className="px-2 py-0.5 text-[10px] border border-white/40 cursor-pointer">EQ</button>
            <input type="range" min={0} max={100} value={vol} onChange={(e) => setVol(Number(e.target.value))} className="w-16 accent-white" />
          </div>
        </div>
        {sharedOverlays}
      </div>
    );
  }

  /* 7. WINDOWS 11 — FLUENT 2 MICA MEDIA PLAYER (+ Mini-Player & WMP Legacy toggle) */
  return (
    <div
      ref={containerRef}
      data-testid="mediaplayer-fluent11"
      dir={isFa ? 'rtl' : 'ltr'}
      className="h-full w-full flex flex-col select-none relative overflow-hidden"
      style={{
        background: isLightModern ? '#F3F4F6' : '#18181C',
        color: isLightModern ? '#0F172A' : '#F8FAFC',
      }}
      {...rootDndProps}
    >
      {miniMode ? (
        <div className="flex-1 flex flex-col items-center justify-center p-4 gap-3 bg-gradient-to-br from-[#2E1065] via-[#1E293B] to-[#0F172A] text-white">
          {activeTrack && <AlbumCover3D track={activeTrack} size={110} accent="#F97316" />}
          <div className="text-center">
            <div className="font-bold text-sm">{activeTrack?.title}</div>
            <div className="text-xs text-slate-300">{activeTrack?.artist}</div>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={handlePrev} className="p-2 rounded-full hover:bg-white/10 cursor-pointer"><SvgPrev /></button>
            <button type="button" onClick={handleTogglePlay} className="w-11 h-11 rounded-full bg-gradient-to-r from-[#F97316] to-[#EC4899] flex items-center justify-center shadow-lg cursor-pointer">
              {playing ? <SvgPause s={16} /> : <SvgPlay s={16} />}
            </button>
            <button type="button" onClick={handleNext} className="p-2 rounded-full hover:bg-white/10 cursor-pointer"><SvgNext /></button>
          </div>
          <button type="button" onClick={() => setMiniMode(false)} className="text-xs underline text-sky-300 cursor-pointer">
            Expand Full Player
          </button>
        </div>
      ) : (
        <>
          <div className="flex-1 min-h-0 flex">
            <aside className={`w-[178px] shrink-0 p-3 flex flex-col gap-1 border-r ${isLightModern ? 'bg-[#E9ECEF] border-slate-200' : 'bg-[#202026] border-white/10'}`}>
              <div className="flex items-center gap-2 px-2 pb-2 font-bold text-sm">
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" fill="#F97316" />
                  <polygon points="10,7.5 17,12 10,16.5" fill="#FFFFFF" />
                </svg>
                <span>Media Player</span>
              </div>
              {([
                ['nowplaying', isFa ? 'در حال پخش' : 'Now Playing'],
                ['library', isFa ? 'کتابخانه موسیقی' : 'Music Library'],
                ['videos', isFa ? 'ویدئوها' : 'Video Library'],
                ['playlists', isFa ? 'لیست پخش' : 'Play Queue'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`w-full text-start px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    tab === id
                      ? isLightModern ? 'bg-white shadow-sm text-orange-600 font-bold' : 'bg-white/10 text-orange-400 font-bold'
                      : 'hover:bg-current/5'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 px-3 py-1.5 rounded-lg text-[11px] bg-orange-500/20 text-orange-400 font-semibold hover:bg-orange-500/30 cursor-pointer text-start"
              >
                + {isFa ? 'افزودن فایل PC' : 'Add Local Files'}
              </button>
              <button
                type="button"
                onClick={() => setMiniMode(true)}
                className="px-3 py-1.5 rounded-lg text-[11px] border border-current/15 hover:bg-current/5 cursor-pointer text-start"
              >
                {isFa ? 'حالت کوچک' : 'Mini Player'}
              </button>
              <button
                type="button"
                onClick={() => setLegacyWmp12(true)}
                className="mt-auto px-3 py-1.5 rounded-lg text-[10.5px] border border-current/15 hover:bg-current/5 cursor-pointer text-start"
              >
                Open WMP Legacy
              </button>
            </aside>

            <div className="flex-1 min-w-0 flex flex-col relative">
              {tab === 'nowplaying' ? (
                <div className="flex-1 min-h-0 flex flex-col">
                  {renderViewport()}
                  {statusMsg && (
                    <div className="px-3 py-0.5 text-[10px] bg-emerald-600/20 text-emerald-300 border-t border-emerald-500/30">
                      {statusMsg}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {visibleTracks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => { playTrack(t, true); setTab('nowplaying'); }}
                      className={`p-2.5 rounded-xl border text-left space-y-1.5 cursor-pointer transition-colors ${
                        t.id === activeTrack?.id
                          ? 'border-orange-500 bg-orange-500/15'
                          : isLightModern ? 'bg-white border-slate-200 hover:bg-slate-50' : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <AlbumCover3D track={t} size={92} accent="#F97316" />
                      <div className="text-xs font-semibold truncate">{t.title}</div>
                      <div className="text-[10px] opacity-65 truncate">{t.artist} · {t.source.toUpperCase()}</div>
                    </button>
                  ))}
                </div>
              )}
              {dragOver && (
                <div className="absolute inset-0 bg-orange-500/25 border-2 border-dashed border-orange-400 flex items-center justify-center font-bold text-sm pointer-events-none">
                  Drop audio/video files to persist in IndexedDB
                </div>
              )}
            </div>
          </div>

          {/* Bottom Fluent 2 Control Bar */}
          <div className={`px-4 py-2.5 border-t flex flex-col gap-1.5 shrink-0 ${isLightModern ? 'bg-white border-slate-200' : 'bg-[#202026] border-white/10'}`}>
            <div className="h-1.5 rounded-full bg-current/15 overflow-hidden cursor-pointer" onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              seekTo((e.clientX - r.left) / r.width);
            }}>
              <div className="h-full bg-gradient-to-r from-[#F97316] to-[#EC4899]" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {activeTrack && <AlbumCover3D track={activeTrack} size={34} accent="#F97316" />}
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{activeTrack?.title}</div>
                  <div className="text-[10px] opacity-65 truncate">{activeTrack?.artist} · {formatTimeMMSS(curTime)} / {formatTimeMMSS(duration)}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={handlePrev} className="p-1.5 rounded-full hover:bg-current/10 cursor-pointer"><SvgPrev /></button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="w-9 h-9 rounded-full text-white bg-gradient-to-r from-[#F97316] to-[#EC4899] flex items-center justify-center shadow cursor-pointer"
                >
                  {playing ? <SvgPause s={15} /> : <SvgPlay s={15} />}
                </button>
                <button type="button" onClick={handleNext} className="p-1.5 rounded-full hover:bg-current/10 cursor-pointer"><SvgNext /></button>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value) as 0.5 | 1 | 1.5 | 2)}
                  className="bg-transparent border border-current/25 rounded px-1 py-0.5"
                >
                  <option value={0.5} className="text-black">0.5x</option>
                  <option value={1} className="text-black">1x</option>
                  <option value={1.5} className="text-black">1.5x</option>
                  <option value={2} className="text-black">2x</option>
                </select>
                <button type="button" onClick={() => setEqOpen((v) => !v)} className="px-2 py-0.5 rounded border border-current/25 cursor-pointer">EQ</button>
                <button type="button" onClick={toggleFullscreen} className="px-2 py-0.5 rounded border border-current/25 cursor-pointer">Full</button>
                <button type="button" onClick={() => setMuted((m) => !m)} className="cursor-pointer"><SvgVol muted={muted} /></button>
                <input type="range" min={0} max={100} value={vol} onChange={(e) => setVol(Number(e.target.value))} className="w-16 accent-orange-500" />
              </div>
            </div>
          </div>
        </>
      )}
      {sharedOverlays}
    </div>
  );
};
