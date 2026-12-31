/**
 * Phase 5C-2: Unified Web Audio DSP Engine, Real 10-Band EQ, Museum Synth Tracks,
 * PCM WAV Encoder, Runtime Media Blob Registry & Global SMTC MediaSessionStore.
 * - Real 10-Band BiquadFilterNode Graphic Equalizer (60Hz .. 16kHz, -12dB..+12dB)
 * - 8 Classic Winamp EQ Presets
 * - 4 Built-In Synthesized Stereo Museum Tracks (client-side PCM -> WAV Blob, zero external URLs)
 * - Runtime Media Blob Registry (keeps large MP3/MP4 out of localStorage!)
 * - Pure TypeScript 16-bit PCM WAV encoder + Reverse / Echo / Speed DSP effects
 * - Global Reactive MediaSessionStore powering Taskbar Volume Flyout & Lock Screen controls
 * - Zero Unicode emojis.
 */
import { useEffect, useState } from 'react';
import { SYSTEM_SETTINGS_CHANGE_EVENT, getLiveAudioMix } from './systemSettingsStore';

export const EQ_BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000] as const;

export const EQ_BAND_LABELS = ['60', '170', '310', '600', '1K', '3K', '6K', '12K', '14K', '16K'] as const;

export type EqPresetId =
  | 'flat'
  | 'rock'
  | 'pop'
  | 'techno'
  | 'classical'
  | 'fullbass'
  | 'laptop'
  | 'soft';

export const EQ_PRESETS: Record<EqPresetId, { label: string; bands: number[]; preamp: number }> = {
  flat: { label: 'Flat', preamp: 0, bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  rock: { label: 'Rock', preamp: -1, bands: [5, 4, -2, -4, -2, 2, 5, 6, 6, 6] },
  pop: { label: 'Pop', preamp: 0, bands: [-1, 3, 5, 5, 3, 0, -2, -2, -1, -1] },
  techno: { label: 'Techno', preamp: -1, bands: [6, 5, 1, -3, -3, 1, 5, 6, 6, 5] },
  classical: { label: 'Classical', preamp: 0, bands: [0, 0, 0, 0, 0, 0, -3, -3, -3, -5] },
  fullbass: { label: 'Full Bass', preamp: -2, bands: [8, 7, 5, 2, 0, -2, -3, -3, -2, -2] },
  laptop: { label: 'Laptop', preamp: 1, bands: [2, 5, 3, -1, -2, 1, 3, 5, 7, 8] },
  soft: { label: 'Soft', preamp: 0, bands: [3, 1, 0, -1, 0, 2, 4, 5, 6, 6] },
};

export interface MuseumTrackDef {
  id: string;
  title: string;
  artist: string;
  fileName: string;
  bpm: number;
  durationSec: number;
  description: string;
}

export const MUSEUM_SYNTH_TRACKS: MuseumTrackDef[] = [
  {
    id: 'llama-intro',
    title: 'Llama Whip Intro (Chiptune Demo)',
    artist: 'Winamp 2.91 Museum',
    fileName: 'Winamp_Demo_Intro.wav',
    bpm: 132,
    durationSec: 12,
    description: 'Bright classic square/sawtooth arpeggio tribute',
  },
  {
    id: 'vapor-95',
    title: 'Midnight Vaporwave Loop',
    artist: 'Windows 95 Analog',
    fileName: 'Win95_Midnight_Vapor.wav',
    bpm: 96,
    durationSec: 14,
    description: 'Warm detuned FM synth pad & nostalgic bassline',
  },
  {
    id: 'bliss-meadow',
    title: 'Bliss Meadow Chime',
    artist: 'Windows XP Luna',
    fileName: 'Bliss_Meadow_Synth.wav',
    bpm: 112,
    durationSec: 13,
    description: 'Airy electric piano & sunlit harmonic chimes',
  },
  {
    id: 'fluent-ambient',
    title: 'Fluent Glass Ambient',
    artist: 'Windows 11 Mica',
    fileName: 'Fluent_Glass_Ambient.wav',
    bpm: 84,
    durationSec: 14,
    description: 'Deep crystalline Fmaj9 ambient soundscape',
  },
  {
    id: 'passport-mid',
    title: 'PASSPORT.MID',
    artist: 'Windows 3.1 MIDI',
    fileName: 'PASSPORT.MID',
    bpm: 122,
    durationSec: 16,
    description: 'Upbeat 1992 FM Rhodes & walking bass classic',
  },
  {
    id: 'canyon-mid',
    title: 'CANYON.MID',
    artist: 'Windows 3.1 / 95 MIDI',
    fileName: 'CANYON.MID',
    bpm: 130,
    durationSec: 18,
    description: 'Bright George Stone-inspired Latin-jazz marimba & brass riff',
  },
  {
    id: 'clouds-mid',
    title: 'CLOUDS.MID',
    artist: 'Windows 95 MIDI',
    fileName: 'CLOUDS.MID',
    bpm: 98,
    durationSec: 16,
    description: 'Dreamy floating synth chimes over warm pads',
  },
  {
    id: 'onestop-mid',
    title: 'ONESTOP.MID',
    artist: 'Windows 98 SE MIDI',
    fileName: 'ONESTOP.MID',
    bpm: 138,
    durationSec: 18,
    description: 'Energetic rock-fusion synth organ & driving arpeggio',
  },
  {
    id: 'xp-welcome-wma',
    title: 'XP_Welcome_Title.wma',
    artist: 'Windows XP OOBE',
    fileName: 'XP_Welcome_Title.wma',
    bpm: 92,
    durationSec: 20,
    description: 'Velorn-inspired dreamy ambient chords & sparkling Rhodes',
  },
  {
    id: 'flourish-mid',
    title: 'FLOURISH.MID',
    artist: 'Windows XP MIDI',
    fileName: 'FLOURISH.MID',
    bpm: 124,
    durationSec: 16,
    description: 'Sparkling baroque-electronic harpsichord flourish',
  },
  {
    id: 'town-mid',
    title: 'TOWN.MID',
    artist: 'Windows XP MIDI',
    fileName: 'TOWN.MID',
    bpm: 108,
    durationSec: 16,
    description: 'Cozy breezy acoustic-synth town melody',
  },
];

/* ============================================================================
 * 1. SINGLETON AUDIO CONTEXT & RUNTIME MEDIA REGISTRY
 * ========================================================================== */

let sharedCtx: AudioContext | null = null;

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export interface RuntimeMediaEntry {
  id: string;
  name: string;
  kind: 'audio' | 'video';
  url: string;
  blob: Blob;
  size: number;
}

const runtimeRegistry = new Map<string, RuntimeMediaEntry>();
const museumUrlCache = new Map<string, string>();
let runtimeSeq = 1;

export function registerRuntimeMedia(blob: Blob, name: string, kind: 'audio' | 'video'): string {
  const id = `rm-${Date.now()}-${runtimeSeq++}`;
  const url = URL.createObjectURL(blob);
  runtimeRegistry.set(id, { id, name, kind, url, blob, size: blob.size });
  return id;
}

export function getRuntimeMedia(id: string): RuntimeMediaEntry | undefined {
  return runtimeRegistry.get(id);
}

export function listRuntimeMedia(): RuntimeMediaEntry[] {
  return Array.from(runtimeRegistry.values());
}

export function revokeRuntimeMedia(id: string): void {
  const hit = runtimeRegistry.get(id);
  if (hit) {
    try {
      URL.revokeObjectURL(hit.url);
    } catch {
      /* ignore */
    }
    runtimeRegistry.delete(id);
  }
}

/* ============================================================================
 * 2. PURE TYPESCRIPT 16-BIT PCM WAV ENCODER & AUDIO DSP EFFECTS
 * ========================================================================== */

export function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, Math.max(1, buffer.numberOfChannels));
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export function reverseAudioBuffer(ctx: AudioContext, buffer: AudioBuffer): AudioBuffer {
  const out = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const src = buffer.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0, n = src.length; i < n; i++) {
      dst[i] = src[n - 1 - i];
    }
  }
  return out;
}

export function applyEchoToBuffer(
  ctx: AudioContext,
  buffer: AudioBuffer,
  delaySec = 0.24,
  decay = 0.45,
): AudioBuffer {
  const delaySamples = Math.round(delaySec * buffer.sampleRate);
  const extraTail = Math.round(delaySec * 2.5 * buffer.sampleRate);
  const outLen = buffer.length + extraTail;
  const out = ctx.createBuffer(buffer.numberOfChannels, outLen, buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const src = buffer.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0; i < outLen; i++) {
      let sample = i < src.length ? src[i] : 0;
      if (i >= delaySamples) {
        sample += dst[i - delaySamples] * decay;
      }
      dst[i] = Math.max(-0.98, Math.min(0.98, sample));
    }
  }
  return out;
}

export function changeSpeedBuffer(
  ctx: AudioContext,
  buffer: AudioBuffer,
  rate: 0.5 | 2,
): AudioBuffer {
  const nextLen = Math.max(256, Math.round(buffer.length / rate));
  const out = ctx.createBuffer(buffer.numberOfChannels, nextLen, buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const src = buffer.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0; i < nextLen; i++) {
      const pos = i * rate;
      const i0 = Math.floor(pos);
      const frac = pos - i0;
      const s0 = src[Math.min(i0, src.length - 1)];
      const s1 = src[Math.min(i0 + 1, src.length - 1)];
      dst[i] = s0 + (s1 - s0) * frac;
    }
  }
  return out;
}

/**
 * Generates an expressive multi-syllable formant/melodic demo clip so visitors
 * without a microphone can still test Reverse, Echo, Speed 2x/0.5x & WAV export.
 */
export function createDemoVoiceBuffer(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const duration = 2.6;
  const len = Math.floor(sr * duration);
  const buf = ctx.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);

  const notes = [
    { t0: 0.08, t1: 0.42, f0: 260, f1: 310 },
    { t0: 0.48, t1: 0.85, f0: 330, f1: 392 },
    { t0: 0.94, t1: 1.38, f0: 440, f1: 349 },
    { t0: 1.48, t1: 1.92, f0: 392, f1: 523 },
    { t0: 1.98, t1: 2.48, f0: 523, f1: 659 },
  ];

  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let s = 0;
    for (const n of notes) {
      if (t >= n.t0 && t <= n.t1) {
        const u = (t - n.t0) / (n.t1 - n.t0);
        const env = Math.sin(u * Math.PI);
        const freq = n.f0 + (n.f1 - n.f0) * u;
        phase += (2 * Math.PI * freq) / sr;
        // formant-style harmonic blend mimicking vocal speech chime
        s += env * (0.45 * Math.sin(phase) + 0.25 * Math.sin(phase * 2) + 0.14 * Math.sin(phase * 3) + 0.08 * Math.sin(phase * 5));
      }
    }
    data[i] = Math.max(-0.95, Math.min(0.95, s));
  }
  return buf;
}

/* ============================================================================
 * 3. CLIENT-SIDE SYNTHESIZED MUSEUM TRACK GENERATOR (4 WAV BLOBS)
 * ========================================================================== */

function synthTrackToWavBlob(track: MuseumTrackDef): Blob {
  const sr = 22050;
  const len = Math.floor(sr * track.durationSec);
  const left = new Float32Array(len);
  const right = new Float32Array(len);

  const beatSec = 60 / track.bpm;
  const scaleMap: Record<string, number[]> = {
    'llama-intro': [261.63, 329.63, 392.0, 523.25, 392.0, 440.0, 523.25, 659.25],
    'vapor-95': [174.61, 220.0, 261.63, 329.63, 196.0, 246.94, 293.66, 392.0],
    'bliss-meadow': [293.66, 369.99, 440.0, 587.33, 329.63, 415.3, 493.88, 659.25],
    'fluent-ambient': [174.61, 220.0, 261.63, 329.63, 392.0, 440.0, 329.63, 261.63],
    'passport-mid': [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66, 349.23, 440.0, 523.25, 493.88],
    'canyon-mid': [329.63, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 392.0, 440.0, 523.25, 659.25, 523.25],
    'clouds-mid': [261.63, 329.63, 392.0, 523.25, 587.33, 523.25, 392.0, 329.63],
    'onestop-mid': [220.0, 261.63, 329.63, 440.0, 392.0, 329.63, 293.66, 349.23, 440.0, 523.25, 493.88, 392.0],
    'xp-welcome-wma': [246.94, 329.63, 392.0, 493.88, 587.33, 493.88, 440.0, 329.63, 261.63, 392.0, 493.88, 659.25],
    'flourish-mid': [293.66, 349.23, 440.0, 523.25, 587.33, 659.25, 587.33, 440.0, 392.0, 523.25],
    'town-mid': [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
  };
  const notes = scaleMap[track.id] ?? scaleMap['bliss-meadow'];

  let pLead = 0;
  let pBass = 0;
  let pPad = 0;

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const beatPos = t / beatSec;
    const step = Math.floor(beatPos * 2);
    const bar = Math.floor(beatPos / 4);
    const sub = (beatPos * 2) % 1;

    const noteFreq = notes[step % notes.length];
    const bassFreq = notes[(bar * 2) % 4] * 0.5;
    const padFreq = notes[bar % 4] * (track.id === 'fluent-ambient' ? 1 : 0.75);

    pLead += (2 * Math.PI * noteFreq) / sr;
    pBass += (2 * Math.PI * bassFreq) / sr;
    pPad += (2 * Math.PI * padFreq) / sr;

    let lead = 0;
    let bass = 0;
    let pad = 0;
    let kick = 0;

    if (track.id === 'llama-intro') {
      const env = Math.exp(-sub * 5.2);
      lead = env * (Math.sin(pLead) > 0 ? 0.24 : -0.24) * 0.7;
      bass = Math.exp(-(beatPos % 1) * 4.5) * Math.sin(pBass) * 0.34;
      pad = Math.sin(pPad * 1.5) * 0.08;
      const kp = beatPos % 1;
      kick = kp < 0.14 ? Math.sin(2 * Math.PI * (120 - kp * 680) * kp) * Math.exp(-kp * 22) * 0.35 : 0;
    } else if (track.id === 'vapor-95') {
      const env = Math.exp(-sub * 3.0);
      lead = env * (Math.sin(pLead) * 0.22 + Math.sin(pLead * 2.004) * 0.1);
      bass = Math.sin(pBass) * 0.28 + Math.sin(pBass * 2) * 0.08;
      pad = (Math.sin(pPad) + Math.sin(pPad * 1.25) + Math.sin(pPad * 1.5)) * 0.09;
    } else if (track.id === 'bliss-meadow') {
      const env = Math.exp(-sub * 4.2);
      lead = env * (Math.sin(pLead) * 0.26 + Math.sin(pLead * 3) * 0.07);
      bass = Math.sin(pBass) * 0.18;
      pad = (Math.sin(pPad) + Math.sin(pPad * 1.498)) * 0.11;
    } else if (track.id === 'passport-mid' || track.id === 'canyon-mid') {
      const env = Math.exp(-sub * 5.6);
      const fm = Math.sin(pLead + Math.sin(pLead * 2) * (track.id === 'canyon-mid' ? 1.2 : 0.7) * Math.exp(-sub * 8));
      lead = env * fm * 0.28;
      bass = Math.exp(-(beatPos % 1) * 3.8) * (Math.sin(pBass) * 0.3 + Math.sin(pBass * 2) * 0.08);
      pad = (Math.sin(pPad) + Math.sin(pPad * 1.25)) * 0.075;
      const kp = beatPos % 0.5;
      kick = kp < 0.09 ? Math.sin(2 * Math.PI * (140 - kp * 750) * kp) * Math.exp(-kp * 28) * 0.24 : 0;
    } else if (track.id === 'onestop-mid') {
      const env = Math.exp(-sub * 4.8);
      const saw = ((pLead / (2 * Math.PI)) % 1) * 2 - 1;
      lead = env * (saw * 0.16 + Math.sin(pLead) * 0.16);
      bass = (Math.sin(pBass) > 0 ? 0.16 : -0.16) * Math.exp(-(beatPos % 0.5) * 4.2);
      pad = (Math.sin(pPad) + Math.sin(pPad * 1.5)) * 0.08;
      const kp = beatPos % 1;
      kick = kp < 0.12 ? Math.sin(2 * Math.PI * (135 - kp * 680) * kp) * Math.exp(-kp * 22) * 0.3 : 0;
    } else if (track.id === 'xp-welcome-wma') {
      const swell = 0.52 + 0.48 * Math.sin(t * 0.42);
      const env = Math.exp(-sub * 2.8);
      lead = env * (Math.sin(pLead) * 0.2 + Math.sin(pLead * 2) * 0.06 + Math.sin(pLead * 3) * 0.04);
      bass = Math.sin(pBass) * 0.22 * swell;
      pad = (Math.sin(pPad) + Math.sin(pPad * 1.189) + Math.sin(pPad * 1.498) + Math.sin(pPad * 1.887)) * 0.085 * swell;
    } else if (track.id === 'flourish-mid' || track.id === 'clouds-mid' || track.id === 'town-mid') {
      const env = Math.exp(-sub * (track.id === 'flourish-mid' ? 6.0 : 3.6));
      lead = env * (Math.sin(pLead) * 0.23 + Math.sin(pLead * (track.id === 'flourish-mid' ? 3 : 2)) * 0.08);
      bass = Math.sin(pBass) * 0.18;
      pad = (Math.sin(pPad) + Math.sin(pPad * 1.333) + Math.sin(pPad * 1.5)) * 0.08;
    } else {
      const swell = 0.55 + 0.45 * Math.sin(t * 0.45);
      lead = Math.sin(pLead) * 0.14 * Math.exp(-sub * 2.4);
      bass = Math.sin(pBass) * 0.2 * swell;
      pad = (Math.sin(pPad) + Math.sin(pPad * 1.25) + Math.sin(pPad * 1.5) + Math.sin(pPad * 1.875)) * 0.09 * swell;
    }

    // Subtle stereo spread + fade edges to prevent click
    const fade = Math.min(1, t / 0.08, (track.durationSec - t) / 0.25);
    const mono = (lead + bass + pad + kick) * fade;
    const pan = 0.16 * Math.sin(t * 1.4);
    left[i] = Math.max(-0.95, Math.min(0.95, mono + lead * pan));
    right[i] = Math.max(-0.95, Math.min(0.95, mono - lead * pan));
  }

  // Write WAV directly without requiring AudioContext creation
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = len * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const v = new DataView(ab);
  const ws = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
  };
  ws(0, 'RIFF');
  v.setUint32(4, 36 + dataSize, true);
  ws(8, 'WAVE');
  ws(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, numChannels, true);
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * blockAlign, true);
  v.setUint16(32, blockAlign, true);
  v.setUint16(34, 16, true);
  ws(36, 'data');
  v.setUint32(40, dataSize, true);
  let off = 44;
  for (let i = 0; i < len; i++) {
    const sl = left[i];
    const srVal = right[i];
    v.setInt16(off, sl < 0 ? sl * 0x8000 : sl * 0x7fff, true);
    off += 2;
    v.setInt16(off, srVal < 0 ? srVal * 0x8000 : srVal * 0x7fff, true);
    off += 2;
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export function getMuseumTrackUrl(trackId: string): string {
  try {
    const cached = museumUrlCache.get(trackId);
    if (cached) return cached;
    const def = MUSEUM_SYNTH_TRACKS.find((t) => t.id === trackId) ?? MUSEUM_SYNTH_TRACKS[0];
    const blob = synthTrackToWavBlob(def);
    const url = URL.createObjectURL(blob);
    museumUrlCache.set(def.id, url);
    return url;
  } catch {
    return '';
  }
}

export function resolveVfsMediaSource(content: string | undefined): {
  url: string;
  kind: 'audio' | 'video' | null;
  title?: string;
} {
  if (!content) return { url: '', kind: null };
  if (content.startsWith('__MUSEUM_TRACK__:')) {
    const id = content.replace('__MUSEUM_TRACK__:', '').trim();
    const def = MUSEUM_SYNTH_TRACKS.find((t) => t.id === id);
    return { url: getMuseumTrackUrl(id), kind: 'audio', title: def?.title };
  }
  if (content.startsWith('__RUNTIME_MEDIA__:')) {
    const id = content.replace('__RUNTIME_MEDIA__:', '').trim();
    const hit = getRuntimeMedia(id);
    return hit ? { url: hit.url, kind: hit.kind, title: hit.name } : { url: '', kind: null };
  }
  if (content.startsWith('data:audio/')) return { url: content, kind: 'audio' };
  if (content.startsWith('data:video/')) return { url: content, kind: 'video' };
  return { url: '', kind: null };
}

/* ============================================================================
 * 4. REAL 10-BAND WEB AUDIO DSP RACK (EQ + PAN + ANALYSER + SYSTEM MIXER)
 * ========================================================================== */

export interface MediaDspChain {
  connectElement: (el: HTMLMediaElement) => void;
  setEqEnabled: (on: boolean) => void;
  setPreampDb: (db: number) => void;
  setBandGain: (index: number, db: number) => void;
  setAllBands: (gains: number[], preampDb?: number) => void;
  setBalance: (pan: number) => void;
  setPlayerVolume: (vol01: number) => void;
  getAnalyser: () => AnalyserNode | null;
  syncSystemMix: () => void;
  dispose: () => void;
}

const elementSourceMap = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();

export function createMediaDspChain(): MediaDspChain {
  let ctx: AudioContext | null = null;
  let preamp: GainNode | null = null;
  let filters: BiquadFilterNode[] = [];
  let panner: StereoPannerNode | null = null;
  let analyser: AnalyserNode | null = null;
  let playerGain: GainNode | null = null;
  let mixerGain: GainNode | null = null;
  let eqEnabled = true;
  let preampDb = 0;
  let bandGains: number[] = Array(10).fill(0);
  let playerVol = 0.85;
  let balance = 0;

  const ensureGraph = () => {
    if (ctx) return ctx;
    try {
      ctx = getSharedAudioContext();
      if (!ctx) return null;
      preamp = ctx.createGain();
      filters = EQ_BANDS.map((freq) => {
        const f = ctx!.createBiquadFilter();
        f.type = 'peaking';
        f.frequency.value = freq;
        f.Q.value = 1.4;
        f.gain.value = 0;
        return f;
      });
      panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      playerGain = ctx.createGain();
      mixerGain = ctx.createGain();

      let node: AudioNode = preamp;
      for (const f of filters) {
        node.connect(f);
        node = f;
      }
      if (panner) {
        node.connect(panner);
        node = panner;
      }
      node.connect(analyser);
      analyser.connect(playerGain);
      playerGain.connect(mixerGain);
      mixerGain.connect(ctx.destination);

      applyAll();
      return ctx;
    } catch {
      ctx = null;
      preamp = null;
      filters = [];
      panner = null;
      analyser = null;
      playerGain = null;
      mixerGain = null;
      return null;
    }
  };

  const syncSystemMix = () => {
    const c = ctx;
    if (!mixerGain || !c) return;
    try {
      const mix = getLiveAudioMix();
      mixerGain.gain.setTargetAtTime(mix.master * mix.media, c.currentTime, 0.02);
      // W3C Web Audio spec forbids StereoPannerNode.channelCountMode = 'max'.
      // Apply mono downmixing safely on mixerGain (GainNode allows 'max' | 'explicit').
      mixerGain.channelCount = mix.monoAudio ? 1 : 2;
      mixerGain.channelCountMode = mix.monoAudio ? 'explicit' : 'max';
    } catch {
      /* ignore browser-specific Web Audio channelCount restrictions */
    }
  };

  const applyAll = () => {
    const c = ctx;
    if (!c) return;
    try {
      if (preamp) {
        const linear = eqEnabled ? Math.pow(10, preampDb / 20) : 1;
        preamp.gain.setTargetAtTime(linear, c.currentTime, 0.02);
      }
      filters.forEach((f, i) => {
        f.gain.setTargetAtTime(eqEnabled ? bandGains[i] ?? 0 : 0, c.currentTime, 0.02);
      });
      if (panner) panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, balance)), c.currentTime, 0.02);
      if (playerGain) playerGain.gain.setTargetAtTime(Math.max(0, Math.min(1, playerVol)), c.currentTime, 0.02);
      syncSystemMix();
    } catch {
      /* ignore Web Audio parameter scheduling errors */
    }
  };

  const onSettings = () => syncSystemMix();
  if (typeof window !== 'undefined') {
    window.addEventListener(SYSTEM_SETTINGS_CHANGE_EVENT, onSettings);
  }

  return {
    connectElement(el: HTMLMediaElement) {
      try {
        const c = ensureGraph();
        if (!c || !preamp) return;
        let src = elementSourceMap.get(el);
        if (!src) {
          src = c.createMediaElementSource(el);
          elementSourceMap.set(el, src);
        }
        try {
          src.disconnect();
        } catch {
          /* ignore */
        }
        src.connect(preamp);
      } catch {
        /* fallback cleanly to native HTMLMediaElement output */
      }
    },
    setEqEnabled(on: boolean) {
      eqEnabled = on;
      applyAll();
    },
    setPreampDb(db: number) {
      preampDb = Math.max(-12, Math.min(12, db));
      applyAll();
    },
    setBandGain(index: number, db: number) {
      bandGains[index] = Math.max(-12, Math.min(12, db));
      if (filters[index] && ctx) {
        filters[index].gain.setTargetAtTime(eqEnabled ? bandGains[index] : 0, ctx.currentTime, 0.02);
      }
    },
    setAllBands(gains: number[], nextPreamp?: number) {
      bandGains = gains.slice(0, 10);
      if (typeof nextPreamp === 'number') preampDb = nextPreamp;
      applyAll();
    },
    setBalance(pan: number) {
      balance = pan;
      if (panner && ctx) {
        panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime, 0.02);
      }
    },
    setPlayerVolume(vol01: number) {
      playerVol = vol01;
      if (playerGain && ctx) {
        playerGain.gain.setTargetAtTime(Math.max(0, Math.min(1, vol01)), ctx.currentTime, 0.02);
      }
    },
    getAnalyser() {
      return analyser;
    },
    syncSystemMix,
    dispose() {
      if (typeof window !== 'undefined') {
        window.removeEventListener(SYSTEM_SETTINGS_CHANGE_EVENT, onSettings);
      }
      try {
        preamp?.disconnect();
        filters.forEach((f) => f.disconnect());
        panner?.disconnect();
        analyser?.disconnect();
        playerGain?.disconnect();
        mixerGain?.disconnect();
      } catch {
        /* ignore */
      }
    },
  };
}

/* ============================================================================
 * 5. GLOBAL REACTIVE MEDIA SESSION STORE (SMTC: Volume Flyout + Lock Screen)
 * ========================================================================== */

export interface MediaSessionState {
  activePlayer: 'winamp' | 'wmp' | null;
  title: string;
  artist: string;
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  hasVideo: boolean;
}

export interface MediaSessionHandlers {
  toggle?: () => void;
  next?: () => void;
  prev?: () => void;
}

const SMTC_EVENT = 'wes:media-session-change';

let sessionState: MediaSessionState = {
  activePlayer: null,
  title: '',
  artist: '',
  duration: 0,
  currentTime: 0,
  isPlaying: false,
  hasVideo: false,
};

let sessionHandlers: MediaSessionHandlers = {};

export function publishMediaSession(
  patch: Partial<MediaSessionState>,
  handlers?: MediaSessionHandlers,
): void {
  if (handlers) sessionHandlers = handlers;
  const next: MediaSessionState = { ...sessionState, ...patch };
  const changed =
    next.activePlayer !== sessionState.activePlayer ||
    next.title !== sessionState.title ||
    next.artist !== sessionState.artist ||
    next.duration !== sessionState.duration ||
    Math.floor(next.currentTime) !== Math.floor(sessionState.currentTime) ||
    next.isPlaying !== sessionState.isPlaying ||
    next.hasVideo !== sessionState.hasVideo;
  if (!changed) return;
  sessionState = next;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SMTC_EVENT));
  }
}

export function clearMediaSession(player: 'winamp' | 'wmp'): void {
  if (sessionState.activePlayer !== player) return;
  sessionState = {
    activePlayer: null,
    title: '',
    artist: '',
    duration: 0,
    currentTime: 0,
    isPlaying: false,
    hasVideo: false,
  };
  sessionHandlers = {};
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SMTC_EVENT));
  }
}

export function triggerMediaSessionAction(action: 'toggle' | 'next' | 'prev'): void {
  if (action === 'toggle') sessionHandlers.toggle?.();
  else if (action === 'next') sessionHandlers.next?.();
  else if (action === 'prev') sessionHandlers.prev?.();
}

export function getMediaSession(): MediaSessionState {
  return sessionState;
}

export function useMediaSession(): MediaSessionState {
  const [state, setState] = useState<MediaSessionState>(() => sessionState);
  useEffect(() => {
    const sync = () => setState(sessionState);
    window.addEventListener(SMTC_EVENT, sync);
    return () => window.removeEventListener(SMTC_EVENT, sync);
  }, []);
  return state;
}

export function formatTimeMMSS(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const s = Math.floor(sec);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
