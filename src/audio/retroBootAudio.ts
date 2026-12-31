/**
 * Phase 5F-2A: Lazy, Mute-Safe 1985-1999 Vintage Hardware Audio Synthesizer
 * - Strictly honors kernel `Muted` registry key and `getLiveAudioMix()`.
 * - Every oscillator and noise buffer source is cleanly stopped and cleaned up
 *   on completion or `AbortSignal` cancellation (zero leaked AudioNodes).
 * - Zero external audio assets, zero Unicode emojis.
 */
import { SIM_REG_PATH, getValue as getKernelValue, useRegistry } from '../kernel/registry';
import { getLiveAudioMix } from '../system/systemSettingsStore';

export type DialupHandshakeStage =
  | 'dialtone'
  | 'dtmf'
  | 'answer'
  | 'carrier'
  | 'connected';

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!sharedCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      sharedCtx = new Ctor();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {
        /* ignore autoplay block */
      });
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function getEffectiveGain(): number {
  try {
    const mutedVal = getKernelValue(useRegistry.getState().tree, SIM_REG_PATH, 'Muted')?.data;
    if (Number(mutedVal) === 1) return 0;
    const mix = getLiveAudioMix();
    if (!mix.systemSoundsEnabled) return 0;
    return Math.max(0, Math.min(1, mix.master * mix.system));
  } catch {
    return 0.35;
  }
}

function playOsc(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  offsetSec = 0,
  freqEnd?: number,
): OscillatorNode {
  const now = ctx.currentTime + offsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd !== undefined && freqEnd !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0005, gainPeak), now + 0.006);
  gain.gain.setValueAtTime(Math.max(0.0005, gainPeak), Math.max(now + 0.008, now + duration - 0.012));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
  return osc;
}

function playNoiseBurst(
  ctx: AudioContext,
  duration: number,
  filterFreq: number,
  q: number,
  gainPeak: number,
  offsetSec = 0,
  filterType: BiquadFilterType = 'bandpass',
): AudioBufferSourceNode {
  const sampleCount = Math.max(128, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + offsetSec);
  filter.Q.setValueAtTime(q, ctx.currentTime + offsetSec);
  const gain = ctx.createGain();
  const now = ctx.currentTime + offsetSec;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0005, gainPeak), now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration + 0.02);
  return src;
}

/** Iconic 1000 Hz 110ms IBM/Award PC-speaker POST single beep. */
export function playPostBeep(): void {
  const vol = getEffectiveGain();
  if (vol <= 0.01) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    playOsc(ctx, 1000, 0.11, 'square', 0.055 * vol, 0);
  } catch {
    /* ignore */
  }
}

/** Authentic 1985 5.25"/3.5" floppy drive stepper-motor seek rattle. */
export function playFloppySeek(): void {
  const vol = getEffectiveGain();
  if (vol <= 0.01) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    [0, 0.09, 0.21, 0.34].forEach((offset, idx) => {
      playOsc(ctx, 108 + idx * 14, 0.048, 'sawtooth', 0.045 * vol, offset, 72);
      playNoiseBurst(ctx, 0.052, 620 + idx * 120, 3.2, 0.032 * vol, offset);
    });
  } catch {
    /* ignore */
  }
}

/** Subtle vintage IDE hard-disk head seek tick burst. */
export function playHddTick(): void {
  const vol = getEffectiveGain();
  if (vol <= 0.01) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    [0, 0.055, 0.13, 0.19, 0.28].forEach((offset) => {
      playNoiseBurst(ctx, 0.022, 1650 + Math.random() * 550, 4.5, 0.035 * vol, offset);
    });
  } catch {
    /* ignore */
  }
}

const DTMF_PAIRS: Record<string, [number, number]> = {
  '0': [941, 1336], '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
  '*': [941, 1209], '#': [941, 1477],
};

function waitMs(ms: number, signal?: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve(false);
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(true);
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(false);
    };
    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Authentic 4-stage Web Audio 56K V.90 modem handshake:
 * 1) Dial Tone (350 + 440 Hz)
 * 2) DTMF tones (phone digits, defaulting to 5550198)
 * 3) 2100 Hz V.25/V.8 answer tone with phase pulse
 * 4) V.90 digital screech & carrier negotiation
 */
export async function playDialup56kHandshake(
  onStage?: (stage: DialupHandshakeStage) => void,
  signal?: AbortSignal,
  phoneDigits = '5550198',
): Promise<boolean> {
  const activeNodes: Array<{ stop: () => void }> = [];
  const stopAll = () => {
    activeNodes.forEach((node) => {
      try {
        node.stop();
      } catch {
        /* already stopped */
      }
    });
    activeNodes.length = 0;
  };

  if (signal?.aborted) return false;
  const abortListener = () => stopAll();
  signal?.addEventListener('abort', abortListener, { once: true });

  const vol = getEffectiveGain();
  const ctx = vol > 0.01 ? getCtx() : null;
  const digits = phoneDigits.replace(/[^0-9*#]/g, '').slice(0, 10) || '5550198';

  try {
    // Stage 1: Dial Tone (~650ms)
    onStage?.('dialtone');
    if (ctx && vol > 0.01) {
      activeNodes.push(playOsc(ctx, 350, 0.62, 'sine', 0.055 * vol, 0));
      activeNodes.push(playOsc(ctx, 440, 0.62, 'sine', 0.055 * vol, 0));
    }
    if (!(await waitMs(650, signal))) return false;

    // Stage 2: DTMF Digits (~1050ms)
    onStage?.('dtmf');
    const stepMs = Math.max(105, Math.min(150, Math.floor(1050 / Math.max(1, digits.length))));
    for (let i = 0; i < digits.length; i++) {
      if (signal?.aborted) return false;
      const pair = DTMF_PAIRS[digits[i]];
      if (ctx && vol > 0.01 && pair) {
        activeNodes.push(playOsc(ctx, pair[0], 0.085, 'sine', 0.062 * vol, 0));
        activeNodes.push(playOsc(ctx, pair[1], 0.085, 'sine', 0.062 * vol, 0));
      }
      if (!(await waitMs(stepMs, signal))) return false;
    }

    // Stage 3: 2100 Hz Answer Tone (~800ms)
    onStage?.('answer');
    if (ctx && vol > 0.01) {
      activeNodes.push(playOsc(ctx, 2100, 0.36, 'sine', 0.065 * vol, 0));
      activeNodes.push(playOsc(ctx, 2100, 0.36, 'sine', 0.065 * vol, 0.39));
    }
    if (!(await waitMs(800, signal))) return false;

    // Stage 4: Iconic V.90 Carrier Negotiation & Digital Screech (~1300ms)
    onStage?.('carrier');
    if (ctx && vol > 0.01) {
      activeNodes.push(playOsc(ctx, 1200, 0.25, 'square', 0.032 * vol, 0, 2400));
      activeNodes.push(playOsc(ctx, 2400, 0.25, 'sine', 0.04 * vol, 0.22, 1650));
      activeNodes.push(playNoiseBurst(ctx, 0.58, 1950, 2.2, 0.055 * vol, 0.28));
      activeNodes.push(playOsc(ctx, 1800, 0.3, 'sawtooth', 0.025 * vol, 0.55, 2900));
      activeNodes.push(playNoiseBurst(ctx, 0.45, 2600, 3.0, 0.042 * vol, 0.82));
      activeNodes.push(playOsc(ctx, 2225, 0.14, 'sine', 0.032 * vol, 1.08, 1980));
    }
    if (!(await waitMs(1300, signal))) return false;

    onStage?.('connected');
    return true;
  } catch {
    onStage?.('connected');
    return true;
  } finally {
    signal?.removeEventListener('abort', abortListener);
    stopAll();
  }
}

/** Rising optical CD-ROM spindle motor spin-up and focus tick. */
export function playCdSpinUp(): void {
  const vol = getEffectiveGain();
  if (vol <= 0.01) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    playOsc(ctx, 110, 0.85, 'triangle', 0.04 * vol, 0, 520);
    playNoiseBurst(ctx, 0.9, 980, 1.6, 0.026 * vol, 0.04);
    playOsc(ctx, 1850, 0.03, 'square', 0.025 * vol, 0.26);
  } catch {
    /* ignore */
  }
}

/** Nostalgic 3-note 1999 CD-R burn completion fanfare. */
export function playCdBurnDone(): void {
  const vol = getEffectiveGain();
  if (vol <= 0.01) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    playOsc(ctx, 523.25, 0.14, 'triangle', 0.08 * vol, 0);
    playOsc(ctx, 659.25, 0.14, 'triangle', 0.08 * vol, 0.11);
    playOsc(ctx, 1046.5, 0.34, 'triangle', 0.095 * vol, 0.22);
  } catch {
    /* ignore */
  }
}

/** Crisp mechanical dot-matrix / laser printer paper feed rollers & head buzz. */
export function playPrinterFeed(): void {
  const vol = getEffectiveGain();
  if (vol <= 0.01) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    playNoiseBurst(ctx, 0.28, 720, 2.5, 0.048 * vol, 0);
    playOsc(ctx, 195, 0.22, 'sawtooth', 0.025 * vol, 0.05, 160);
    [0.32, 0.56, 0.8].forEach((offset) => {
      playOsc(ctx, 420, 0.13, 'square', 0.02 * vol, offset, 510);
      playNoiseBurst(ctx, 0.14, 2100, 3.8, 0.028 * vol, offset);
    });
  } catch {
    /* ignore */
  }
}
