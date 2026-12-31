/**
 * Pure Web Audio API acoustics for the Phase 4C-1 Retro Browser Engine.
 * Zero external audio assets; safely no-ops when muted or locked.
 */

import { getLiveAudioMix } from '../system/systemSettingsStore';

let sharedCtx: AudioContext | null = null;
let lastDialBurstMs = 0;

function mixGain(channel: 'system' | 'browser' | 'media'): number {
  const mix = getLiveAudioMix();
  if (channel === 'system' && !mix.systemSoundsEnabled) return 0;
  return mix.master * mix[channel];
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!sharedCtx) {
      sharedCtx = new AudioCtor();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    const mix = getLiveAudioMix();
    try {
      const maxCh = sharedCtx.destination.maxChannelCount || 2;
      sharedCtx.destination.channelCount = mix.monoAudio ? 1 : Math.min(2, maxCh);
    } catch {
      /* ignore channelCount restrictions */
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

/** Crisp classic Internet Explorer navigation click (~42ms subtle dual-impulse). */
export function playIeNavClick(isMuted: boolean): void {
  const scale = mixGain('browser');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Short filtered wood/plastic click transient
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.022);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09 * scale, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);

    // Subtle secondary micro-tick
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(980, now + 0.012);
    osc2.frequency.exponentialRampToValueAtTime(340, now + 0.04);

    gain2.gain.setValueAtTime(0.0001, now + 0.012);
    gain2.gain.linearRampToValueAtTime(0.045 * scale, now + 0.016);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.012);
    osc2.stop(now + 0.05);
  } catch {
    /* ignore Web Audio runtime issues */
  }
}

/** Brief, gentle synthesized 56k carrier handshake burst (~950ms, throttled). */
export function playDialUpBurst(isMuted: boolean): void {
  const scale = mixGain('browser');
  if (isMuted || scale <= 0.001) return;
  const nowMs = Date.now();
  if (nowMs - lastDialBurstMs < 1400) return;
  lastDialBurstMs = nowMs;

  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.045 * scale, now + 0.04);
    master.gain.setValueAtTime(0.045 * scale, now + 0.65);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.96);
    master.connect(ctx.destination);

    // DTMF-style brief dial-chirp
    const toneA = ctx.createOscillator();
    const toneB = ctx.createOscillator();
    toneA.type = 'sine';
    toneB.type = 'sine';
    toneA.frequency.setValueAtTime(1209, now);
    toneB.frequency.setValueAtTime(770, now);
    toneA.frequency.setValueAtTime(2100, now + 0.16);
    toneB.frequency.setValueAtTime(1850, now + 0.16);
    toneA.frequency.setValueAtTime(1650, now + 0.42);
    toneB.frequency.setValueAtTime(1950, now + 0.42);

    const toneGain = ctx.createGain();
    toneGain.gain.setValueAtTime(0.5, now);
    toneGain.gain.exponentialRampToValueAtTime(0.18, now + 0.92);

    toneA.connect(toneGain);
    toneB.connect(toneGain);
    toneGain.connect(master);

    toneA.start(now);
    toneB.start(now);
    toneA.stop(now + 0.95);
    toneB.stop(now + 0.95);

    // Soft carrier hiss modulation
    const bufferSize = Math.floor(ctx.sampleRate * 0.6);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1700, now + 0.34);
    filter.Q.setValueAtTime(2.6, now + 0.34);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now + 0.34);
    noiseGain.gain.linearRampToValueAtTime(0.55, now + 0.44);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now + 0.34);
    noise.stop(now + 0.94);
  } catch {
    /* ignore */
  }
}

/** Iconic Windows XP IE6 Pop-Up Blocker muted "blop" thud. */
export function playPopupBlockedSound(isMuted: boolean): void {
  const scale = mixGain('browser');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.085);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11 * scale, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.115);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  } catch {
    /* ignore */
  }
}

/** Crisp 1985 PC-Speaker SysOp bell / terminal double-pip (880Hz -> 1100Hz, ~90ms). */
export function playPcSpeakerBell(isMuted: boolean): void {
  const scale = mixGain('system');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const playPip = (freq: number, startOffset: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(0.04 * scale, now + startOffset + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.01);
    };
    playPip(880, 0, 0.045);
    playPip(1100, 0.055, 0.06);
  } catch {
    /* ignore */
  }
}

export interface GeoCitiesMidiPlayer {
  start: () => void;
  stop: () => void;
  setMuted: (muted: boolean) => void;
  setTrack: (trackIndex: number) => void;
}

export const GEOCITIES_MIDI_TRACKS = [
  { id: 0, file: 'cyber_dreams.mid', title: 'Cyber Dreams (1999)' },
  { id: 1, file: 'neon_highway.mid', title: 'Neon Highway' },
  { id: 2, file: 'starlight_99.mid', title: 'Starlight ’99' },
] as const;

/**
 * Self-contained 3-track 8-bit chiptune arpeggio jukebox for GeoCities 1999.
 * Strictly OFF until start() is called; guarantees full timer cleanup on stop().
 */
export function createGeoCitiesMidiPlayer(): GeoCitiesMidiPlayer {
  let timerId: number | null = null;
  let muted = false;
  let step = 0;
  let trackIdx = 0;

  const trackDefs = [
    {
      tempoMs: 220,
      lead: [
        523.25, 659.25, 783.99, 659.25,
        440.0, 523.25, 659.25, 523.25,
        349.23, 440.0, 523.25, 659.25,
        392.0, 493.88, 587.33, 783.99,
      ],
      bass: [130.81, 130.81, 110.0, 110.0, 87.31, 87.31, 98.0, 98.0],
    },
    {
      tempoMs: 175,
      lead: [
        440.0, 523.25, 659.25, 880.0,
        783.99, 659.25, 523.25, 659.25,
        392.0, 493.88, 587.33, 783.99,
        659.25, 587.33, 493.88, 587.33,
      ],
      bass: [110.0, 110.0, 98.0, 98.0, 87.31, 87.31, 98.0, 110.0],
    },
    {
      tempoMs: 255,
      lead: [
        659.25, 783.99, 987.77, 783.99,
        587.33, 659.25, 783.99, 659.25,
        523.25, 659.25, 783.99, 659.25,
        493.88, 587.33, 739.99, 587.33,
      ],
      bass: [164.81, 164.81, 146.83, 146.83, 130.81, 130.81, 123.47, 146.83],
    },
  ];

  const playStep = () => {
    const def = trackDefs[trackIdx] ?? trackDefs[0];
    const scale = mixGain('media');
    if (muted || scale <= 0.001) {
      step = (step + 1) % def.lead.length;
      return;
    }
    const ctx = getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const leadFreq = def.lead[step];
      const bassFreq = def.bass[Math.floor(step / 2) % def.bass.length];

      const lead = ctx.createOscillator();
      const leadGain = ctx.createGain();
      lead.type = trackIdx === 2 ? 'triangle' : 'square';
      lead.frequency.setValueAtTime(leadFreq, now);
      leadGain.gain.setValueAtTime(0.0001, now);
      leadGain.gain.linearRampToValueAtTime(0.022 * scale, now + 0.01);
      leadGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      lead.connect(leadGain);
      leadGain.connect(ctx.destination);
      lead.start(now);
      lead.stop(now + 0.21);

      if (step % 2 === 0) {
        const bass = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(bassFreq, now);
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.linearRampToValueAtTime(0.032 * scale, now + 0.012);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        bass.connect(bassGain);
        bassGain.connect(ctx.destination);
        bass.start(now);
        bass.stop(now + 0.3);
      }

      step = (step + 1) % def.lead.length;
    } catch {
      /* ignore */
    }
  };

  const restartIntervalIfPlaying = () => {
    if (timerId === null) return;
    window.clearInterval(timerId);
    const def = trackDefs[trackIdx] ?? trackDefs[0];
    timerId = window.setInterval(playStep, def.tempoMs);
  };

  return {
    start: () => {
      if (timerId !== null) return;
      playStep();
      const def = trackDefs[trackIdx] ?? trackDefs[0];
      timerId = window.setInterval(playStep, def.tempoMs);
    },
    stop: () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
      step = 0;
    },
    setMuted: (nextMuted: boolean) => {
      muted = nextMuted;
    },
    setTrack: (nextIdx: number) => {
      trackIdx = Math.max(0, Math.min(trackDefs.length - 1, nextIdx));
      step = 0;
      restartIntervalIfPlaying();
    },
  };
}

/** Pleasant IE6 File Download completion chime (C6 -> E6 -> G6). */
export function playDownloadCompleteChime(isMuted: boolean): void {
  const scale = mixGain('browser');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [1046.5, 1318.51, 1567.98];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.0001, now + i * 0.085);
      gain.gain.linearRampToValueAtTime(0.055 * scale, now + i * 0.085 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.26);
    });
  } catch {
    /* ignore */
  }
}

/** Crisp retro 8-bit jump pip for the Offline Chrome Dino Runner. */
export function playDinoJumpPip(isMuted: boolean): void {
  const scale = mixGain('browser');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.085);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032 * scale, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  } catch {
    /* ignore */
  }
}

/** Retro descending pip for Chrome Dino Runner collision. */
export function playDinoGameOverPip(isMuted: boolean): void {
  const scale = mixGain('browser');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.2);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.038 * scale, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  } catch {
    /* ignore */
  }
}

/** Gentle era-authentic notification chime (balloon pop in XP/7, crisp ping in 10/11). */
export function playOsNotifyChime(era: string, isMuted: boolean): void {
  const scale = mixGain('system');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const isModern = era === '10' || era === '11' || era === '8';
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (isModern) {
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
    } else {
      osc.frequency.setValueAtTime(490, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.075);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055 * scale, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    /* ignore */
  }
}

/** Playful soft pop for Facebook 2009 Poke actions. */
export function playPokePop(isMuted: boolean): void {
  const scale = mixGain('browser');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08 * scale, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  } catch {
    /* ignore */
  }
}

export interface Yt2009SynthPlayer {
  start: () => void;
  stop: () => void;
  setVolume: (vol: number) => void;
  setMuted: (muted: boolean) => void;
}

/** Original procedural 2009 atmospheric tutorial trance-pad arpeggio loop. */
export function createYt2009SynthPlayer(): Yt2009SynthPlayer {
  let timerId: number | null = null;
  let volume = 0.5;
  let muted = false;
  let step = 0;
  const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0, 440.0, 523.25, 440.0, 349.23];

  const tick = () => {
    const scale = mixGain('media');
    if (muted || volume <= 0.01 || scale <= 0.001) {
      step = (step + 1) % notes.length;
      return;
    }
    const ctx = getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);

      osc.frequency.setValueAtTime(notes[step], now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032 * volume * scale, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
      step = (step + 1) % notes.length;
    } catch {
      /* ignore */
    }
  };

  return {
    start: () => {
      if (timerId !== null) return;
      tick();
      timerId = window.setInterval(tick, 240);
    },
    stop: () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
      step = 0;
    },
    setVolume: (v: number) => {
      volume = Math.max(0, Math.min(1, v));
    },
    setMuted: (m: boolean) => {
      muted = m;
    },
  };
}

/** Authentic Windows PnP hardware connect chime (2-note ascending warm marimba/bell) for Device Manager scans. */
export function playHardwarePlugChime(isMuted: boolean): void {
  const scale = mixGain('system');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const playNote = (freq: number, offset: number, dur: number, vol: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(vol * scale, now + offset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.02);
    };
    playNote(523.25, 0, 0.14, 0.075);
    playNote(659.25, 0.095, 0.18, 0.07);
    playNote(783.99, 0.19, 0.26, 0.06);
  } catch {
    /* ignore */
  }
}

/** Crisp tactile detent pop for Win 11 Snap Layouts & keyboard/edge window snaps. */
export function playSnapPop(isMuted: boolean): void {
  const scale = mixGain('system');
  if (isMuted || scale <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.055);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065 * scale, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  } catch {
    /* ignore */
  }
}
