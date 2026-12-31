/**
 * Phase 5E-1: Authentic `Windows Movie Maker 2.1` (`moviemk.exe` — Win XP Signature Studio)
 * - Iconic XP Blue & Silver 3-pane layout with `<AdaptiveDrawerLayout>` for compact screens
 * - Imports real images from `C:\Pictures` (incl. MS Paint art) + PC image drops
 * - Pre-loaded 3-clip starter project (`XP_Memories_Demo.mswmm`)
 * - Authentic XP Blue Title Cards & End Credits
 * - 6 live Canvas transitions (`crossfade`, `wipe`, `iris`, `pixelate`, `zoom`, `bars`)
 * - 4 video effects (`none`, `sepia`, `film`, `cool`)
 * - Save/Open Project (`.mswmm`) in Shared VFS via `VfsFileDialog`
 * - REAL `.WEBM` Video Export (`canvas.captureStream(30)` + `MediaRecorder`) saved straight
 *   into `C:\Videos` via `registerRuntimeMedia` (immediately playable in Windows Media Player!)
 *   + PC download + graceful PNG Storyboard Sheet fallback when MediaRecorder is unsupported.
 * - Zero Unicode emojis; strict RAF & MediaRecorder cleanup on unmount.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdaptiveDrawerLayout } from '../components/AdaptiveDrawerLayout';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import { registerRuntimeMedia } from '../system/mediaDspEngine';
import {
  VFS_VIDEOS_ID,
  createFile as vfsCreateFile,
  isImageNode,
  readFile as vfsReadFile,
  useVfs,
} from '../system/vfsStore';
import { VfsFileDialog } from './explorer/VfsFileDialog';

export const MOVIEMAKER_OPEN_EVENT = 'wes:open-moviemaker';

export interface MovieMakerOpenPayload {
  nodeId?: string;
  fileName?: string;
}

export function openMovieMaker(payload?: MovieMakerOpenPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<MovieMakerOpenPayload>(MOVIEMAKER_OPEN_EVENT, { detail: payload ?? {} }),
  );
}

type TransitionId = 'crossfade' | 'wipe' | 'iris' | 'pixelate' | 'zoom' | 'bars';
type EffectId = 'none' | 'sepia' | 'film' | 'cool';

export interface MovieClip {
  id: string;
  kind: 'title' | 'image';
  title: string;
  caption: string;
  durationSec: number;
  transition: TransitionId;
  effect: EffectId;
  imageUrl?: string;
  bgColor?: string;
}

const DEFAULT_CLIPS: MovieClip[] = [
  {
    id: 'clip-1',
    kind: 'title',
    title: 'Windows Museum · Collector\'s Edition',
    caption: 'Memories from Windows XP (2001)',
    durationSec: 3,
    transition: 'crossfade',
    effect: 'none',
    bgColor: '#0B4BB5',
  },
  {
    id: 'clip-2',
    kind: 'title',
    title: 'Create & Share',
    caption: 'Import MS Paint art or PC photos into C:\\Pictures!',
    durationSec: 3,
    transition: 'iris',
    effect: 'none',
    bgColor: '#155E75',
  },
  {
    id: 'clip-3',
    kind: 'title',
    title: 'Directed by You',
    caption: 'Exported with Windows Movie Maker 2.1',
    durationSec: 3,
    transition: 'wipe',
    effect: 'cool',
    bgColor: '#1E3A8A',
  },
];

function drawClipToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clip: MovieClip,
  loadedImages: Map<string, HTMLImageElement>,
  progress: number,
): void {
  ctx.save();
  if (clip.kind === 'image' && clip.imageUrl && loadedImages.has(clip.imageUrl)) {
    const img = loadedImages.get(clip.imageUrl)!;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, w, h);
    const scale = clip.transition === 'zoom' ? 1 + progress * 0.14 : 1;
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
    ctx.save();
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, clip.bgColor ?? '#0B4BB5');
    grad.addColorStop(1, '#031B4E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px Tahoma, Segoe UI, sans-serif';
    ctx.fillText(clip.title, w / 2, h / 2 - 12);
    ctx.font = '15px Tahoma, Segoe UI, sans-serif';
    ctx.fillStyle = '#DBEAFE';
    ctx.fillText(clip.caption, w / 2, h / 2 + 24);
  }

  // Video effect overlays
  if (clip.effect === 'sepia') {
    ctx.fillStyle = 'rgba(112, 66, 20, 0.34)';
    ctx.fillRect(0, 0, w, h);
  } else if (clip.effect === 'cool') {
    ctx.fillStyle = 'rgba(14, 116, 144, 0.22)';
    ctx.fillRect(0, 0, w, h);
  } else if (clip.effect === 'film') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    const xLine = (Math.floor(progress * 97) * 53) % w;
    ctx.fillRect(xLine, 0, 1.5, h);
  }

  // Caption bar on image clips
  if (clip.kind === 'image' && clip.caption) {
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.fillRect(0, h - 42, w, 42);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px Tahoma, sans-serif';
    ctx.fillText(clip.caption, w / 2, h - 16);
  }

  // Opening transition wipe / iris / bars / fade
  if (progress < 0.25) {
    const t = progress / 0.25;
    if (clip.transition === 'crossfade') {
      ctx.fillStyle = `rgba(0,0,0,${1 - t})`;
      ctx.fillRect(0, 0, w, h);
    } else if (clip.transition === 'wipe') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(w * t, 0, w * (1 - t), h);
    } else if (clip.transition === 'bars') {
      ctx.fillStyle = '#000000';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(0, (h / 6) * i, w, (h / 6) * (1 - t));
      }
    } else if (clip.transition === 'iris') {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(1, (1 - t) * Math.max(w, h));
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, t * Math.max(w, h) * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    } else if (clip.transition === 'pixelate') {
      ctx.fillStyle = `rgba(15,23,42,${(1 - t) * 0.85})`;
      const blk = Math.max(8, Math.round((1 - t) * 40));
      for (let gx = 0; gx < w; gx += blk) {
        for (let gy = 0; gy < h; gy += blk) {
          if ((gx + gy) % (blk * 2) === 0) ctx.fillRect(gx, gy, blk, blk);
        }
      }
    }
  }
  ctx.restore();
}

export const MovieMakerApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const wm = useWindowManager();
  const { nodes } = useVfs();

  const [open, setOpen] = useState(false);
  const [clips, setClips] = useState<MovieClip[]>(DEFAULT_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string>(DEFAULT_CLIPS[0].id);
  const [playing, setPlaying] = useState(false);
  const [playTime, setPlayTime] = useState(0);
  const [exportPct, setExportPct] = useState<number | null>(null);
  const [lastVideoNodeId, setLastVideoNodeId] = useState<string | null>(null);
  const [movieName, setMovieName] = useState('XP_Memories_Demo');
  const [statusMsg, setStatusMsg] = useState('');
  const [vfsDialog, setVfsDialog] = useState<'open' | 'save' | null>(null);
  const win = useWindowDragResize({
    open,
    defaultWidth: 900,
    defaultHeight: 610,
    minWidth: 420,
    minHeight: 340,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pcImgRef = useRef<HTMLInputElement | null>(null);
  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<MovieMakerOpenPayload>).detail ?? {};
      setOpen(true);
      win.bringToFront();
      if (detail.nodeId) {
        const raw = vfsReadFile(detail.nodeId);
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as { clips?: MovieClip[] };
            if (Array.isArray(parsed.clips) && parsed.clips.length > 0) {
              setClips(parsed.clips);
              setSelectedClipId(parsed.clips[0].id);
            }
          } catch {
            /* ignore invalid project */
          }
        }
        if (detail.fileName) setMovieName(detail.fileName.replace(/\.mswmm$/i, ''));
      }
    };
    window.addEventListener(MOVIEMAKER_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(MOVIEMAKER_OPEN_EVENT, onOpen);
  }, []);

  const totalDuration = useMemo(
    () => Math.max(1, clips.reduce((s, c) => s + c.durationSec, 0)),
    [clips],
  );

  const vfsPictures = useMemo(
    () => Object.values(nodes).filter((n) => isImageNode(n) && n.parentId !== VFS_IDS.recycle),
    [nodes],
  );

  // Preload image clips safely
  useEffect(() => {
    clips.forEach((c) => {
      if (c.kind === 'image' && c.imageUrl && !imgCacheRef.current.has(c.imageUrl)) {
        const img = new Image();
        img.src = c.imageUrl;
        img.onload = () => imgCacheRef.current.set(c.imageUrl!, img);
      }
    });
  }, [clips]);

  const drawAtTime = useCallback(
    (sec: number) => {
      const cv = canvasRef.current;
      const ctx = cv?.getContext('2d');
      if (!cv || !ctx || clips.length === 0) return;
      let acc = 0;
      let activeClip = clips[0];
      let localProgress = 0;
      for (const c of clips) {
        if (sec <= acc + c.durationSec || c === clips[clips.length - 1]) {
          activeClip = c;
          localProgress = Math.max(0, Math.min(1, (sec - acc) / c.durationSec));
          break;
        }
        acc += c.durationSec;
      }
      drawClipToCanvas(ctx, cv.width, cv.height, activeClip, imgCacheRef.current, localProgress);
    },
    [clips],
  );

  useEffect(() => {
    if (!open) return;
    drawAtTime(playTime);
  }, [open, playTime, drawAtTime]);

  useEffect(() => {
    if (!playing || !open) return;
    let lastTs = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.08, (ts - lastTs) / 1000);
      lastTs = ts;
      setPlayTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [playing, open, totalDuration]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          /* ignore */
        }
      }
    };
  }, []);

  if (!open) return null;

  const selectedClip = clips.find((c) => c.id === selectedClipId) ?? clips[0];

  const addTitleCard = (isCredits = false) => {
    const id = `clip-${Date.now()}`;
    setClips((prev) => [
      ...prev,
      {
        id,
        kind: 'title',
        title: isCredits ? 'THE END' : 'Title Card',
        caption: isCredits ? 'Windows Museum · Collector\'s Edition' : 'Edit this subtitle',
        durationSec: 3,
        transition: 'crossfade',
        effect: 'none',
        bgColor: isCredits ? '#0F172A' : '#0B4BB5',
      },
    ]);
    setSelectedClipId(id);
  };

  const addImageClip = (title: string, url: string) => {
    const id = `clip-${Date.now()}`;
    setClips((prev) => [
      ...prev,
      {
        id,
        kind: 'image',
        title,
        caption: title,
        durationSec: 3,
        transition: 'crossfade',
        effect: 'none',
        imageUrl: url,
      },
    ]);
    setSelectedClipId(id);
  };

  const exportWebmOrFallback = async () => {
    const cv = canvasRef.current;
    if (!cv) return;
    setPlaying(false);

    const hasMediaRecorder =
      typeof MediaRecorder !== 'undefined' && typeof cv.captureStream === 'function';

    if (!hasMediaRecorder) {
      // Graceful Storyboard PNG fallback
      drawAtTime(0);
      const pngUrl = cv.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${movieName}_Storyboard.png`;
      a.click();
      setStatusMsg('Exported PNG Storyboard (MediaRecorder unavailable).');
      return;
    }

    const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    const stream = cv.captureStream(30);
    const chunks: BlobPart[] = [];
    const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    recorderRef.current = rec;
    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<Blob>((resolve) => {
      rec.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    });

    rec.start();
    setExportPct(0);

    const stepMs = 50;
    const renderDuration = Math.min(totalDuration, 12);
    const steps = Math.max(10, Math.round((renderDuration * 1000) / stepMs));
    for (let i = 0; i <= steps; i++) {
      drawAtTime((i / steps) * totalDuration);
      setExportPct(Math.round((i / steps) * 100));
      await new Promise((r) => window.setTimeout(r, stepMs));
    }

    rec.stop();
    stream.getTracks().forEach((t) => t.stop());
    const blob = await donePromise;
    const finalName = `${movieName.replace(/[^a-z0-9_-]/gi, '_') || 'Movie'}.webm`;
    const rid = registerRuntimeMedia(blob, finalName, 'video');
    const created = vfsCreateFile(VFS_VIDEOS_ID, finalName, `__RUNTIME_MEDIA__:${rid}`, 'system');
    if (created) setLastVideoNodeId(created.id);
    setExportPct(null);
    setStatusMsg(`Saved ${finalName} to C:\\Videos!`);
    emitOsNotification({
      title: isFa ? 'ویدیو .WEBM ساخته شد!' : 'Movie Exported (.WEBM)',
      body: `C:\\Videos\\${finalName}`,
      appName: 'Windows Movie Maker 2.1',
      iconKind: 'system',
    });

    // Trigger convenient PC download too
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = finalName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
  };

  const tasksSidebar = (
    <div className="w-48 shrink-0 h-full bg-[#D6DFF7] border-r border-[#7F9DB9] p-2 space-y-2 text-[11px] overflow-y-auto">
      <div className="font-bold text-[#003399] px-1">Movie Tasks</div>
      <div className="bg-white/85 border border-[#7F9DB9] rounded-sm p-2 space-y-1">
        <div className="font-bold text-[#003399]">1. Capture Video</div>
        <button type="button" onClick={() => pcImgRef.current?.click()} className="w-full text-left hover:underline cursor-pointer">
          Import picture from PC
        </button>
        <input
          ref={pcImgRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              const r = new FileReader();
              r.onload = () => {
                if (typeof r.result === 'string') addImageClip(f.name, r.result);
              };
              r.readAsDataURL(f);
            }
            e.target.value = '';
          }}
        />
      </div>
      <div className="bg-white/85 border border-[#7F9DB9] rounded-sm p-2 space-y-1">
        <div className="font-bold text-[#003399]">2. Edit Movie</div>
        <button type="button" onClick={() => addTitleCard(false)} className="w-full text-left hover:underline cursor-pointer">
          Add XP Blue Title Card
        </button>
        <button type="button" onClick={() => addTitleCard(true)} className="w-full text-left hover:underline cursor-pointer">
          Add End Credits
        </button>
      </div>
      <div className="bg-white/85 border border-[#7F9DB9] rounded-sm p-2 space-y-1.5">
        <div className="font-bold text-[#003399]">3. Finish Movie</div>
        <button type="button" onClick={() => setVfsDialog('save')} className="w-full text-left hover:underline cursor-pointer">
          Save project (.mswmm)
        </button>
        <button type="button" onClick={() => setVfsDialog('open')} className="w-full text-left hover:underline cursor-pointer">
          Open project (.mswmm)
        </button>
        <button
          type="button"
          disabled={exportPct !== null}
          onClick={() => void exportWebmOrFallback()}
          className="w-full py-1 px-2 rounded bg-[#0054E3] text-white font-bold cursor-pointer disabled:opacity-50"
        >
          {exportPct !== null ? `Exporting ${exportPct}%` : 'Export .WEBM to Videos'}
        </button>
        {lastVideoNodeId && (
          <button
            type="button"
            onClick={() => wm.open('mediaplayer', { fileId: lastVideoNodeId }, { w: 680, h: 480 })}
            className="w-full py-1 px-2 rounded bg-emerald-600 text-white font-bold cursor-pointer"
          >
            Watch in Media Player
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      data-testid="moviemaker-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className="flex flex-col overflow-hidden border-2 border-[#0054E3] bg-[#ECE9D8] text-black rounded-t-md shadow-2xl text-xs"
    >
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between font-bold text-white shrink-0 select-none cursor-move"
        style={{ background: 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)' }}
      >
          <span>{isFa ? 'ویندوز مووی میکر ۲.۱ (Movie Maker)' : 'Windows Movie Maker 2.1'}</span>
          <button type="button" onClick={() => setOpen(false)} className="w-6 h-6 hover:bg-red-600 rounded cursor-pointer">
            x
          </button>
        </div>

        <AdaptiveDrawerLayout era={era} isFa={isFa} drawerTitle="Movie Tasks" sidebar={tasksSidebar} sidebarWidthClass="w-52">
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Upper Split: Collections + Preview Monitor */}
            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[200px_1fr] overflow-hidden">
              {/* Collections */}
              <div className="bg-white border-r border-[#ACA899] p-2 overflow-y-auto space-y-2">
                <div className="font-bold text-[11px] text-[#003399]">Collections (C:\Pictures)</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {vfsPictures.map((pic) => (
                    <button
                      key={pic.id}
                      type="button"
                      onClick={() => pic.content && addImageClip(pic.name, pic.content)}
                      className="p-1 border border-slate-300 hover:border-[#0054E3] rounded bg-slate-50 cursor-pointer flex flex-col items-center gap-0.5"
                    >
                      {pic.content?.startsWith('data:image/') && (
                        <img src={pic.content} alt={pic.name} className="w-full h-11 object-cover rounded-sm" />
                      )}
                      <span className="text-[9px] truncate w-full">{pic.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 60fps Canvas Preview Monitor */}
              <div className="bg-[#2F3E52] text-white p-3 flex flex-col items-center justify-center gap-2 overflow-auto">
                <canvas
                  ref={canvasRef}
                  width={480}
                  height={270}
                  className="bg-black border border-slate-500 max-w-full h-auto rounded-sm shadow-xl"
                />
                <div className="w-full max-w-[480px] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="px-3 py-1 bg-[#0054E3] hover:bg-[#1E6BFF] rounded font-bold cursor-pointer"
                  >
                    {playing ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPlaying(false); setPlayTime(0); }}
                    className="px-2.5 py-1 bg-white/15 hover:bg-white/25 rounded cursor-pointer"
                  >
                    Stop
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={totalDuration}
                    step={0.1}
                    value={playTime}
                    onChange={(e) => { setPlaying(false); setPlayTime(Number(e.target.value)); }}
                    className="flex-1"
                  />
                  <span className="font-mono text-[10.5px]">
                    {playTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
                  </span>
                </div>
                {statusMsg && (
                  <div className="text-emerald-300 font-semibold text-[11px]">{statusMsg}</div>
                )}
              </div>
            </div>

            {/* Selected Clip Inspector */}
            {selectedClip && (
              <div className="shrink-0 px-3 py-1.5 bg-[#DFDDD2] border-t border-[#ACA899] flex flex-wrap items-center gap-2 text-[11px]">
                <input
                  type="text"
                  value={selectedClip.caption}
                  onChange={(e) =>
                    setClips((prev) => prev.map((c) => (c.id === selectedClip.id ? { ...c, caption: e.target.value } : c)))
                  }
                  className="px-2 py-0.5 bg-white border border-slate-400 w-44 select-text"
                  placeholder="Caption..."
                />
                <select
                  value={selectedClip.transition}
                  onChange={(e) =>
                    setClips((prev) =>
                      prev.map((c) => (c.id === selectedClip.id ? { ...c, transition: e.target.value as TransitionId } : c)),
                    )
                  }
                  className="px-1.5 py-0.5 bg-white border border-slate-400"
                >
                  <option value="crossfade">Crossfade</option>
                  <option value="wipe">Wipe Left</option>
                  <option value="iris">Iris Circle</option>
                  <option value="pixelate">Pixel Dissolve</option>
                  <option value="zoom">Zoom Pan</option>
                  <option value="bars">Bars</option>
                </select>
                <select
                  value={selectedClip.effect}
                  onChange={(e) =>
                    setClips((prev) =>
                      prev.map((c) => (c.id === selectedClip.id ? { ...c, effect: e.target.value as EffectId } : c)),
                    )
                  }
                  className="px-1.5 py-0.5 bg-white border border-slate-400"
                >
                  <option value="none">No Effect</option>
                  <option value="sepia">Sepia</option>
                  <option value="film">Old Film Grain</option>
                  <option value="cool">Cool Blue</option>
                </select>
                <input
                  type="number"
                  min={1.5}
                  max={6}
                  step={0.5}
                  value={selectedClip.durationSec}
                  onChange={(e) =>
                    setClips((prev) =>
                      prev.map((c) => (c.id === selectedClip.id ? { ...c, durationSec: Math.max(1.5, Math.min(6, Number(e.target.value) || 3)) } : c)),
                    )
                  }
                  className="w-14 px-1 py-0.5 bg-white border border-slate-400"
                />
                <span>s</span>
                <button
                  type="button"
                  disabled={clips.length <= 1}
                  onClick={() => setClips((prev) => prev.filter((c) => c.id !== selectedClip.id))}
                  className="ml-auto px-2 py-0.5 bg-rose-100 text-rose-700 border border-rose-300 rounded cursor-pointer disabled:opacity-40"
                >
                  Remove Clip
                </button>
              </div>
            )}

            {/* Storyboard Timeline */}
            <div className="shrink-0 h-24 bg-[#CBD5E1] border-t border-[#7F9DB9] p-2 flex items-center gap-2 overflow-x-auto">
              {clips.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedClipId(c.id);
                    const startAt = clips.slice(0, idx).reduce((s, x) => s + x.durationSec, 0);
                    setPlayTime(startAt + 0.4);
                  }}
                  className={`shrink-0 w-32 h-full rounded border-2 p-1.5 flex flex-col justify-between text-left cursor-pointer ${
                    selectedClipId === c.id ? 'border-[#0054E3] bg-sky-100' : 'border-slate-500 bg-white'
                  }`}
                >
                  <div className="text-[10px] font-bold truncate">{c.title}</div>
                  <div className="text-[9px] font-mono opacity-75">
                    {c.durationSec}s · {c.transition}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </AdaptiveDrawerLayout>

      {vfsDialog && (
        <VfsFileDialog
          open
          mode={vfsDialog}
          era={era}
          isFa={isFa}
          initialDirId={VFS_IDS.documents}
          defaultFileName={`${movieName}.mswmm`}
          filter="all"
          onCancel={() => setVfsDialog(null)}
          onConfirm={({ nodeId, parentId, fileName }) => {
            if (vfsDialog === 'open' && nodeId) {
              try {
                const parsed = JSON.parse(vfsReadFile(nodeId) ?? '{}') as { clips?: MovieClip[] };
                if (Array.isArray(parsed.clips) && parsed.clips.length > 0) setClips(parsed.clips);
              } catch {
                /* ignore */
              }
            } else if (vfsDialog === 'save') {
              const finalName = fileName.toLowerCase().endsWith('.mswmm') ? fileName : `${fileName}.mswmm`;
              vfsCreateFile(parentId, finalName, JSON.stringify({ version: '2.1', clips }, null, 2), 'text');
              setStatusMsg(`Saved project ${finalName}`);
            }
            setVfsDialog(null);
          }}
        />
      )}
      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} />}
    </div>
  );
};
