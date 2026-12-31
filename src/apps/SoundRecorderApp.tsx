/**
 * Phase 5C-2: Nostalgic Live Sound Recorder (`sndrec32.exe`)
 * - Evolves across Win 95/98/XP green CRT oscilloscope -> Vista/7 -> Win 10/11 Fluent Voice Recorder
 * - Real OS Privacy Enforcement: checks `SystemSettingsStore.privacyMic` BEFORE requesting getUserMedia!
 * - Stops all MediaStreamTrack instances cleanly on stop/unmount (zero leaked mic!).
 * - Instant "Synthesize Demo Voice Clip" fallback for mic-less visitors!
 * - Real DSP Effects: Reverse, Add Echo, Speed 2x, Speed 0.5x, Reset Original
 * - Save .WAV straight to Shared VFS (`C:\Music`), Send to Winamp, Download .WAV to PC
 * - Zero Unicode emojis — inline SVGs only.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { emitOsNotification } from '../system/EraNotificationToast';
import {
  applyEchoToBuffer,
  changeSpeedBuffer,
  createDemoVoiceBuffer,
  encodeAudioBufferToWavBlob,
  getSharedAudioContext,
  registerRuntimeMedia,
  reverseAudioBuffer,
} from '../system/mediaDspEngine';
import { useSystemSettings } from '../system/systemSettingsStore';
import { completeQuest } from '../system/questsStore';
import { VFS_MUSIC_ID, createFile as vfsCreateFile } from '../system/vfsStore';

export const SOUND_RECORDER_EVENT = 'wes:open-sound-recorder';

export function openSoundRecorder(): void {
  window.dispatchEvent(new CustomEvent(SOUND_RECORDER_EVENT));
}

export const SoundRecorderApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const { settings: sys, update: updateSys } = useSystemSettings();

  const [open, setOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [micBlockedBanner, setMicBlockedBanner] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [hasBuffer, setHasBuffer] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalBufRef = useRef<AudioBuffer | null>(null);
  const activeBufRef = useRef<AudioBuffer | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(SOUND_RECORDER_EVENT, onOpen);
    return () => window.removeEventListener(SOUND_RECORDER_EVENT, onOpen);
  }, []);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    mediaRecorderRef.current = null;
  }, []);

  const stopPlayback = useCallback(() => {
    try {
      sourceNodeRef.current?.stop();
      sourceNodeRef.current?.disconnect();
    } catch {
      /* ignore */
    }
    sourceNodeRef.current = null;
    setPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stopTracks();
      stopPlayback();
    };
  }, [stopTracks, stopPlayback]);

  // Draw crisp CRT green waveform on canvas whenever buffer updates
  const drawWaveform = useCallback((buf: AudioBuffer | null) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#041108';
    ctx.fillRect(0, 0, w, h);

    // Subtle oscilloscope grid
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    if (!buf) return;
    const data = buf.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    ctx.strokeStyle = '#39FF14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      const start = x * step;
      for (let i = 0; i < step; i++) {
        const v = data[start + i] ?? 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      ctx.moveTo(x, ((1 - max) * h) / 2);
      ctx.lineTo(x, ((1 - min) * h) / 2);
    }
    ctx.stroke();
  }, []);

  useEffect(() => {
    if (open) drawWaveform(activeBufRef.current);
  }, [open, drawWaveform]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
  const isModernDark = (era === '10' || era === '11') && darkMode === 1;

  const applyBuffer = (next: AudioBuffer, msg: string) => {
    activeBufRef.current = next;
    setDurationSec(next.duration);
    setHasBuffer(true);
    drawWaveform(next);
    setStatusMsg(msg);
  };

  const handleSynthesizeDemo = () => {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    stopPlayback();
    const demo = createDemoVoiceBuffer(ctx);
    originalBufRef.current = demo;
    applyBuffer(demo, isFa ? 'کلیپ نمونه آماده است!' : 'Demo synth voice clip ready!');
  };

  const handleStartRecord = async () => {
    if (!sys.privacyMic) {
      setMicBlockedBanner(true);
      return;
    }
    setMicBlockedBanner(false);
    stopPlayback();
    if (!navigator.mediaDevices?.getUserMedia) {
      handleSynthesizeDemo();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        stopTracks();
        const ctx = getSharedAudioContext();
        if (!ctx) return;
        try {
          const ab = await blob.arrayBuffer();
          const decoded = await ctx.decodeAudioData(ab);
          originalBufRef.current = decoded;
          applyBuffer(decoded, isFa ? 'ضبط صدا با موفقیت انجام شد!' : 'Recording captured!');
        } catch {
          handleSynthesizeDemo();
        }
      };
      mr.start();
      setRecording(true);
      setStatusMsg(isFa ? 'در حال ضبط صدا از میکروفون...' : 'Recording from microphone...');
    } catch {
      stopTracks();
      setStatusMsg(isFa ? 'دسترسی به میکروفون رد شد — کلیپ نمونه ساخته شد.' : 'Mic unavailable/denied — generated demo clip.');
      handleSynthesizeDemo();
    }
  };

  const handleStopRecord = () => {
    setRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopTracks();
    }
  };

  const handlePlay = () => {
    const buf = activeBufRef.current;
    const ctx = getSharedAudioContext();
    if (!buf || !ctx) return;
    stopPlayback();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.onended = () => setPlaying(false);
    sourceNodeRef.current = src;
    src.start(0);
    setPlaying(true);
  };

  const handleEffect = (kind: 'reverse' | 'echo' | 'fast' | 'slow' | 'reset') => {
    const ctx = getSharedAudioContext();
    const cur = activeBufRef.current;
    if (!ctx || !cur) return;
    stopPlayback();
    if (kind === 'reset' && originalBufRef.current) {
      applyBuffer(originalBufRef.current, 'Reset to original');
    } else if (kind === 'reverse') {
      applyBuffer(reverseAudioBuffer(ctx, cur), 'Effect: Reversed!');
      completeQuest('q-sound-dsp');
    } else if (kind === 'echo') {
      applyBuffer(applyEchoToBuffer(ctx, cur), 'Effect: Echo added!');
      completeQuest('q-sound-dsp');
    } else if (kind === 'fast') {
      applyBuffer(changeSpeedBuffer(ctx, cur, 2), 'Effect: Speed 2x!');
    } else if (kind === 'slow') {
      applyBuffer(changeSpeedBuffer(ctx, cur, 0.5), 'Effect: Speed 0.5x!');
    }
  };

  const handleSaveToVfs = () => {
    const buf = activeBufRef.current;
    if (!buf) return;
    const blob = encodeAudioBufferToWavBlob(buf);
    const name = `Voice_${Math.floor(Math.random() * 900 + 100)}.wav`;
    if (blob.size <= 450_000) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          vfsCreateFile(VFS_MUSIC_ID, name, reader.result, 'system');
          emitOsNotification({
            title: isFa ? 'فایل WAV ذخیره شد' : 'WAV Saved to VFS',
            body: `C:\\Music\\${name}`,
            appName: 'Sound Recorder',
            iconKind: 'system',
          });
        }
      };
      reader.readAsDataURL(blob);
    } else {
      const rid = registerRuntimeMedia(blob, name, 'audio');
      vfsCreateFile(VFS_MUSIC_ID, name, `__RUNTIME_MEDIA__:${rid}`, 'system');
      emitOsNotification({
        title: isFa ? 'فایل WAV در نشست ذخیره شد' : 'WAV Saved (Session)',
        body: `C:\\Music\\${name}`,
        appName: 'Sound Recorder',
        iconKind: 'system',
      });
    }
    setStatusMsg(`Saved ${name} to C:\\Music`);
  };

  const handleSendToWinamp = () => {
    const buf = activeBufRef.current;
    if (!buf) return;
    const blob = encodeAudioBufferToWavBlob(buf);
    window.dispatchEvent(new CustomEvent('wes:winamp-command', { detail: { action: 'play', blob, name: 'Recorded_Voice.wav' } }));
    setStatusMsg('Sent to Winamp!');
  };

  const handleDownloadWav = () => {
    const buf = activeBufRef.current;
    if (!buf) return;
    const blob = encodeAudioBufferToWavBlob(buf);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Recording_${Date.now()}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <div
      data-testid="sound-recorder-modal"
      className="fixed inset-0 bg-black/45 flex items-center justify-center p-3"
      style={{ zIndex: Z_LAYERS.flyout + 18 }}
      onPointerDown={() => {
        stopTracks();
        stopPlayback();
        setOpen(false);
      }}
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[390px] max-w-[94vw] max-h-[85dvh] overflow-y-auto shadow-2xl border text-xs select-none ${
          isClassic
            ? 'bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040]'
            : isModernDark
              ? 'bg-[#202026] text-slate-100 border-white/15 rounded-2xl'
              : 'bg-[#F3F5F9] text-slate-900 border-black/15 rounded-2xl'
        }`}
      >
        {/* Titlebar */}
        <div
          className="px-3 py-2 flex items-center justify-between font-bold text-white"
          style={{
            background: isClassic ? '#000080' : 'linear-gradient(90deg, #0F172A, #1E3A8A)',
          }}
        >
          <span>{isClassic ? 'Sound - Sound Recorder (sndrec32.exe)' : isFa ? 'ضبط صدا و افکت‌های صوتی' : 'Sound Recorder'}</span>
          <button
            type="button"
            onClick={() => {
              stopTracks();
              stopPlayback();
              setOpen(false);
            }}
            className="w-6 h-6 rounded hover:bg-red-600 flex items-center justify-center cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.7"><path d="M2 2l6 6M8 2L2 8" /></svg>
          </button>
        </div>

        <div className="p-3.5 space-y-3">
          {/* OS Privacy Mic Gate */}
          {(micBlockedBanner || !sys.privacyMic) && (
            <div className="p-2.5 rounded-lg bg-amber-500/20 border border-amber-500/50 text-[11px] flex flex-wrap items-center justify-between gap-2">
              <span>
                {isFa ? 'دسترسی میکروفون در تنظیمات حریم خصوصی خاموش است.' : 'Microphone access is blocked by OS Privacy Settings.'}
              </span>
              <button
                type="button"
                onClick={() => {
                  updateSys({ privacyMic: true });
                  setMicBlockedBanner(false);
                }}
                className="px-2.5 py-1 rounded bg-amber-500 text-black font-bold cursor-pointer"
              >
                {isFa ? 'فعال‌سازی میکروفون' : 'Enable Microphone'}
              </button>
            </div>
          )}

          {/* Green CRT Oscilloscope */}
          <div className="space-y-1.5" dir="ltr">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span>Length: {durationSec.toFixed(2)} sec</span>
              <span className={recording ? 'text-rose-500 font-bold animate-pulse' : playing ? 'text-emerald-600 font-bold' : 'opacity-65'}>
                {recording ? 'REC' : playing ? 'PLAYING' : 'READY'}
              </span>
            </div>
            <canvas ref={canvasRef} width={340} height={74} className="w-full h-[74px] bg-[#041108] border-2 border-[#404040] rounded-xs" />
          </div>

          {/* Transport Controls */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={recording ? handleStopRecord : () => void handleStartRecord()}
              className={`min-h-[38px] rounded-lg font-bold cursor-pointer border ${
                recording ? 'bg-rose-600 text-white border-rose-700' : 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40'
              }`}
            >
              {recording ? (isFa ? 'توقف ضبط' : 'Stop Rec') : (isFa ? 'ضبط صدا' : 'Record')}
            </button>
            <button
              type="button"
              disabled={!hasBuffer}
              onClick={playing ? stopPlayback : handlePlay}
              className="min-h-[38px] rounded-lg bg-emerald-600 disabled:opacity-40 text-white font-bold cursor-pointer"
            >
              {playing ? (isFa ? 'توقف' : 'Stop') : (isFa ? 'پخش' : 'Play')}
            </button>
            <button
              type="button"
              onClick={handleSynthesizeDemo}
              className="min-h-[38px] rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer text-[10.5px]"
            >
              {isFa ? 'کلیپ نمونه' : 'Demo Voice'}
            </button>
          </div>

          {/* Retro DSP Effects Menu */}
          <div className="space-y-1.5 border-t border-current/15 pt-2.5">
            <div className="font-bold text-[10.5px] opacity-75">{isFa ? 'افکت‌های صوتی (DSP)' : 'Effects Menu (Real DSP)'}</div>
            <div className="flex flex-wrap gap-1.5 text-[10.5px]">
              {[
                ['reverse', isFa ? 'برعکس (Reverse)' : 'Reverse'],
                ['echo', isFa ? 'اکو (Echo)' : 'Add Echo'],
                ['fast', isFa ? 'سرعت 2×' : 'Speed 2×'],
                ['slow', isFa ? 'سرعت 0.5×' : 'Speed 0.5×'],
                ['reset', isFa ? 'اصلی' : 'Reset'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  disabled={!hasBuffer}
                  onClick={() => handleEffect(id as 'reverse' | 'echo' | 'fast' | 'slow' | 'reset')}
                  className="px-2.5 py-1 rounded border border-current/20 hover:bg-sky-500/20 disabled:opacity-35 font-semibold cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Save / Export / Winamp */}
          <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-current/15 text-[10.5px]">
            <button type="button" disabled={!hasBuffer} onClick={handleSaveToVfs} className="py-1.5 rounded bg-[#0067C0] disabled:opacity-35 text-white font-semibold cursor-pointer">
              {isFa ? 'ذخیره VFS' : 'Save .WAV'}
            </button>
            <button type="button" disabled={!hasBuffer} onClick={handleSendToWinamp} className="py-1.5 rounded bg-amber-500 disabled:opacity-35 text-black font-semibold cursor-pointer">
              Winamp
            </button>
            <button type="button" disabled={!hasBuffer} onClick={handleDownloadWav} className="py-1.5 rounded border border-current/25 disabled:opacity-35 font-semibold cursor-pointer">
              Download
            </button>
          </div>

          {statusMsg && <div className="text-[10.5px] text-center font-semibold text-sky-600">{statusMsg}</div>}
        </div>
      </div>
    </div>
  );
};
