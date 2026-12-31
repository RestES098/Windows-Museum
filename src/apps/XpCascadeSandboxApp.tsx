/**
 * Phase 5F-2B-Ultra: Interactive Windows XP Error Trail Cascade Sandbox (Run: drwatson / cascade)
 * - Bliss meadow canvas + draggable classic XP "Explorer.exe has encountered a problem" dialog.
 * - Dragging stamps legendary overlapping 2001 XP error cascade trails at 60fps.
 * - Throttled mute-safe Web Audio XP Critical Stop chord bursts respecting getLiveAudioMix().
 * - Auto-Cascade Demo (guaranteed cancelAnimationFrame cleanup), Clear, and Save .PNG to C:\Pictures!
 * - Zero Unicode emojis or dingbats — crisp inline SVGs & Canvas artwork only.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowDragResize } from '../system/windowStackStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import { logOsEvent } from '../system/osEventLogStore';
import { getLiveAudioMix } from '../system/systemSettingsStore';
import { createFile as vfsCreateFile } from '../system/vfsStore';

export const XP_CASCADE_OPEN_EVENT = 'wes:open-xp-cascade';

export function openXpCascadeSandbox(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(XP_CASCADE_OPEN_EVENT));
}

const CANVAS_W = 640;
const CANVAS_H = 380;
const DLG_W = 246;
const DLG_H = 122;

let chordCtx: AudioContext | null = null;
function playXpCriticalChord(muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const mix = getLiveAudioMix();
    if (!mix.systemSoundsEnabled || mix.master <= 0 || mix.system <= 0) return;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!chordCtx) chordCtx = new AudioCtor();
    const ctx = chordCtx;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const gainScale = 0.045 * Math.min(1, mix.master * mix.system);
    [293.66, 369.99, 440.0].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainScale, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  } catch {
    /* ignore */
  }
}

function drawBlissBackdrop(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H * 0.65);
  sky.addColorStop(0, '#1D4ED8');
  sky.addColorStop(0.6, '#60A5FA');
  sky.addColorStop(1, '#DBEAFE');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Soft clouds
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  const drawCloud = (cx: number, cy: number, rx: number, ry: number) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(130, 74, 64, 18);
  drawCloud(164, 66, 48, 16);
  drawCloud(460, 88, 72, 20);
  drawCloud(498, 80, 44, 14);

  // Rolling green Sonoma hill
  const hill = ctx.createLinearGradient(0, CANVAS_H * 0.5, 0, CANVAS_H);
  hill.addColorStop(0, '#84CC16');
  hill.addColorStop(0.55, '#22C55E');
  hill.addColorStop(1, '#15803D');
  ctx.fillStyle = hill;
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_H * 0.62);
  ctx.quadraticCurveTo(CANVAS_W * 0.34, CANVAS_H * 0.42, CANVAS_W * 0.68, CANVAS_H * 0.59);
  ctx.quadraticCurveTo(CANVAS_W * 0.86, CANVAS_H * 0.67, CANVAS_W, CANVAS_H * 0.55);
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.lineTo(0, CANVAS_H);
  ctx.closePath();
  ctx.fill();
}

function stampXpErrorDialog(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x + 3, y + 3, DLG_W, DLG_H);

  // Outer Luna blue frame
  ctx.fillStyle = '#ECE9D8';
  ctx.fillRect(x, y, DLG_W, DLG_H);
  ctx.strokeStyle = '#0054E3';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, DLG_W, DLG_H);

  // Titlebar
  const tb = ctx.createLinearGradient(x, y, x, y + 22);
  tb.addColorStop(0, '#0997FF');
  tb.addColorStop(0.5, '#0053EE');
  tb.addColorStop(1, '#003DD7');
  ctx.fillStyle = tb;
  ctx.fillRect(x + 1, y + 1, DLG_W - 2, 21);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 10.5px Tahoma, sans-serif';
  ctx.fillText('explorer.exe', x + 8, y + 15);

  // Red close box
  ctx.fillStyle = '#D93B24';
  ctx.fillRect(x + DLG_W - 20, y + 4, 15, 14);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + DLG_W - 20, y + 4, 15, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('x', x + DLG_W - 15, y + 14);

  // Red critical X circle
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(x + 26, y + 52, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + 21, y + 47);
  ctx.lineTo(x + 31, y + 57);
  ctx.moveTo(x + 31, y + 47);
  ctx.lineTo(x + 21, y + 57);
  ctx.stroke();

  // Body text
  ctx.fillStyle = '#111827';
  ctx.font = '10px Tahoma, sans-serif';
  ctx.fillText('explorer.exe has encountered a problem', x + 48, y + 47);
  ctx.fillText('and needs to close. We are sorry for', x + 48, y + 60);
  ctx.fillText('the inconvenience.', x + 48, y + 73);

  // Buttons
  const drawBtn = (bx: number, by: number, bw: number, label: string) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx, by, bw, 21);
    ctx.strokeStyle = '#003C74';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, 21);
    ctx.fillStyle = '#000000';
    ctx.font = '9.5px Tahoma, sans-serif';
    ctx.fillText(label, bx + 8, by + 13.5);
  };
  drawBtn(x + 48, y + 89, 98, 'Send Error Report');
  drawBtn(x + 152, y + 89, 72, "Don't Send");
}

export const XpCascadeSandboxApp: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const [muted] = useSimSetting<number>('Muted', 0);
  const isFa = lang === 'fa';

  const [open, setOpen] = useState(false);
  const win = useWindowDragResize({
    open,
    defaultWidth: 668,
    defaultHeight: 495,
    minWidth: 380,
    minHeight: 320,
  });
  const [autoRunning, setAutoRunning] = useState(false);
  const [stampCount, setStampCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);
  const lastSoundRef = useRef(0);
  const autoRafRef = useRef<number | null>(null);

  const resetCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawBlissBackdrop(ctx);
    stampXpErrorDialog(ctx, Math.round((CANVAS_W - DLG_W) / 2), Math.round((CANVAS_H - DLG_H) / 2));
    setStampCount(1);
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setAutoRunning(false);
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(XP_CASCADE_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(XP_CASCADE_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    resetCanvas();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAutoRunning(false);
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      if (autoRafRef.current !== null) cancelAnimationFrame(autoRafRef.current);
      autoRafRef.current = null;
    };
  }, [open, resetCanvas]);

  useEffect(() => {
    if (!open || !autoRunning) {
      if (autoRafRef.current !== null) {
        cancelAnimationFrame(autoRafRef.current);
        autoRafRef.current = null;
      }
      return;
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let x = 26;
    let y = 26;
    let vx = 4.2;
    let vy = 3.1;
    let lastStamp = 0;

    const tick = (now: number) => {
      if (now - lastStamp >= 32) {
        lastStamp = now;
        x += vx;
        y += vy;
        if (x <= 4 || x + DLG_W >= CANVAS_W - 4) vx = -vx;
        if (y <= 4 || y + DLG_H >= CANVAS_H - 4) vy = -vy;
        stampXpErrorDialog(ctx, Math.round(x), Math.round(y));
        setStampCount((c) => c + 1);
        if (now - lastSoundRef.current > 240) {
          lastSoundRef.current = now;
          playXpCriticalChord(muted === 1);
        }
      }
      autoRafRef.current = requestAnimationFrame(tick);
    };
    autoRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (autoRafRef.current !== null) cancelAnimationFrame(autoRafRef.current);
      autoRafRef.current = null;
    };
  }, [open, autoRunning, muted]);

  if (!open || typeof document === 'undefined') return null;

  const paintAtEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const sx = CANVAS_W / Math.max(1, rect.width);
    const sy = CANVAS_H / Math.max(1, rect.height);
    const cx = (e.clientX - rect.left) * sx - DLG_W / 2;
    const cy = (e.clientY - rect.top) * sy - 14;
    stampXpErrorDialog(ctx, Math.max(0, Math.min(CANVAS_W - DLG_W, Math.round(cx))), Math.max(0, Math.min(CANVAS_H - DLG_H, Math.round(cy))));
    setStampCount((c) => c + 1);
    const now = performance.now();
    if (now - lastSoundRef.current > 165) {
      lastSoundRef.current = now;
      playXpCriticalChord(muted === 1);
    }
  };

  const handleSavePng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const fileName = `XP_Cascade_${Date.now().toString().slice(-5)}.png`;
    vfsCreateFile(VFS_IDS.pictures, fileName, dataUrl, 'image');
    logOsEvent({
      log: 'Application',
      level: 'Information',
      eventId: 5002,
      source: 'XP Cascade Sandbox',
      message: `Saved cascade screenshot ${fileName} to C:\\Pictures.`,
      era: 'xp',
    });
    emitOsNotification({
      title: isFa ? 'اثر هنری XP ذخیره شد' : 'Cascade Art Saved',
      body: isFa ? `در C:\\Pictures\\${fileName} ذخیره شد.` : `Saved to C:\\Pictures\\${fileName}.`,
      appName: 'Dr. Watson Sandbox',
      iconKind: 'system',
    });
  };

  const modal = (
    <div
      data-testid="xp-cascade-modal"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={win.bringToFront}
      style={{
        ...win.windowStyle,
        height: 'auto',
        maxHeight: 'calc(100dvh - 110px)',
        fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'Tahoma, sans-serif',
      }}
      className="rounded-t-lg overflow-hidden shadow-2xl border-[3px] border-[#0054E3] bg-[#ECE9D8] text-black text-xs select-none flex flex-col"
    >
      <div
        onPointerDown={win.startDrag}
        className="h-8 px-3 flex items-center justify-between text-white font-bold cursor-move shrink-0"
        style={{ background: 'linear-gradient(180deg, #0997FF 0%, #0053EE 45%, #003DD7 100%)' }}
      >
          <span>Dr. Watson — XP Error Trail Cascade Sandbox</span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => {
              setAutoRunning(false);
              setOpen(false);
            }}
            className="w-5 h-5 rounded-sm bg-rose-600/90 hover:bg-rose-500 text-white font-bold cursor-pointer flex items-center justify-center"
          >
            ×
          </button>
        </div>

        <div className="px-3 py-1.5 flex flex-wrap items-center gap-2 border-b border-[#ACA899] bg-[#F1EFE2]">
          <button
            type="button"
            data-testid="xp-cascade-auto-btn"
            onClick={() => setAutoRunning((v) => !v)}
            className={`px-3 py-1 rounded-[3px] border border-[#003C74] font-bold cursor-pointer ${
              autoRunning ? 'bg-amber-300' : 'bg-white hover:bg-sky-50'
            }`}
          >
            {autoRunning ? 'Stop Auto-Cascade' : 'Auto-Cascade Demo'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoRunning(false);
              resetCanvas();
            }}
            className="px-3 py-1 rounded-[3px] border border-[#7F9DB9] bg-white hover:bg-neutral-100 cursor-pointer"
          >
            Clear Canvas
          </button>
          <button
            type="button"
            data-testid="xp-cascade-save-btn"
            onClick={handleSavePng}
            className="px-3 py-1 rounded-[3px] border border-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-semibold cursor-pointer"
          >
            Save .PNG to C:\Pictures
          </button>
          <span className="ms-auto text-[10.5px] font-mono text-neutral-700">
            Trails: {stampCount}
          </span>
        </div>

        <div className="p-2.5 bg-[#D4D0C8]">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={(e) => {
              draggingRef.current = true;
              paintAtEvent(e);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              paintAtEvent(e);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerLeave={() => {
              draggingRef.current = false;
            }}
            className="w-full h-auto block border-2 border-[#404040] cursor-grab active:cursor-grabbing touch-none"
          />
          <div className="mt-1.5 text-[10.5px] text-neutral-700 text-center">
            {isFa
              ? 'روی صفحه بکشید تا پنجره‌های خطای کلاسیک ویندوز XP دنبال هم تکثیر شوند!'
              : 'Click and drag across Bliss to paint legendary 2001 XP Error Cascade trails!'}
          </div>
        </div>
    </div>
  );

  return createPortal(modal, document.body);
};
