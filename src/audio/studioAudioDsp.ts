/**
 * Phase 5G-1: Pure Client-Side Master Studio Audio DSP Bus (`studioAudioDsp.ts`)
 * - Lazy cached stereo Hall Reverb (`ConvolverNode` procedural smooth exponential-decay impulse response)
 * - Master `DynamicsCompressorNode` (-14 dB threshold, 18 dB knee, 3.5:1 ratio)
 * - Warm tone shelf (`BiquadFilterNode`) + stereo dry/wet spatial mix
 * - Live `AnalyserNode` tap (fftSize 512) for 60fps Oscilloscope readout
 * - Strictly honors registry `Muted`, `systemSoundsEnabled`, `monoAudio`, and `volMaster * volSystem`
 * - Zero external audio files, zero uncaught exceptions, zero leaked nodes.
 */
import { SIM_REG_PATH, getValue, useRegistry } from '../kernel/registry';
import type { EraId } from '../kernel/types';
import { SYSTEM_SETTINGS_CHANGE_EVENT, getLiveAudioMix } from '../system/systemSettingsStore';

export type StudioEraSoundId = EraId | '98';

export interface StudioPolyVoiceOpts {
  freq: number;
  startOffset?: number;
  duration: number;
  type?: OscillatorType;
  peakGain?: number;
  attack?: number;
  detuneCents?: number;
  fmRatio?: number;
  fmIndex?: number;
  lpCutoff?: number;
  lpEndCutoff?: number;
  hpCutoff?: number;
  pan?: number;
  pitchEnd?: number;
}

class StudioAudioDsp {
  private ctx: AudioContext | null = null;
  private voiceBus: GainNode | null = null;
  private warmShelf: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private wetGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private cachedImpulseCtx: AudioContext | null = null;
  private cachedImpulse: AudioBuffer | null = null;
  private autoUnlockAttached = false;

  constructor() {
    this.attachAutoUnlock();
    if (typeof window !== 'undefined') {
      window.addEventListener(SYSTEM_SETTINGS_CHANGE_EVENT, () => {
        this.syncFromRegistry();
      });
    }
  }

  private attachAutoUnlock(): void {
    if (this.autoUnlockAttached || typeof window === 'undefined') return;
    this.autoUnlockAttached = true;
    const onFirstGesture = () => {
      this.unlock();
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
  }

  /**
   * Build a lush, smooth stereo Hall Reverb impulse response ONCE per AudioContext.
   * Layered early reflections + velvet diffused exponential tail.
   */
  private getOrCreateImpulse(ctx: AudioContext): AudioBuffer {
    if (this.cachedImpulse && this.cachedImpulseCtx === ctx) {
      return this.cachedImpulse;
    }
    const rate = ctx.sampleRate;
    const seconds = 2.15;
    const length = Math.max(1, Math.floor(rate * seconds));
    const impulse = ctx.createBuffer(2, length, rate);
    const earlyTaps = [0.011, 0.019, 0.031, 0.047, 0.068, 0.094];

    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      let seed = ch === 0 ? 133791 : 981733;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return (seed / 0xffffffff) * 2 - 1;
      };
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        // Gentle attack envelope avoids metallic slap on transients
        const pre = Math.min(1, i / Math.max(1, rate * 0.018));
        const tailEnv = pre * Math.pow(1 - t, 2.85);
        const white = rand();
        // Damped high frequencies along the tail for silky warm studio hall character
        const damp = 0.28 + 0.55 * (1 - t);
        lp = lp + damp * (white - lp);
        data[i] = lp * tailEnv * 0.62;
      }
      earlyTaps.forEach((tapSec, idx) => {
        const pos = Math.floor((tapSec + ch * 0.0045) * rate);
        if (pos < length) {
          data[pos] += (ch % 2 === 0 ? 1 : -1) * (0.28 / (idx + 1.2));
        }
      });
    }

    this.cachedImpulseCtx = ctx;
    this.cachedImpulse = impulse;
    return impulse;
  }

  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      if (!this.ctx) {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        this.voiceBus = ctx.createGain();
        this.warmShelf = ctx.createBiquadFilter();
        this.warmShelf.type = 'highshelf';
        this.warmShelf.frequency.value = 4200;
        this.warmShelf.gain.value = -1.6;

        this.dryGain = ctx.createGain();
        this.dryGain.gain.value = 0.9;

        this.convolver = ctx.createConvolver();
        this.convolver.buffer = this.getOrCreateImpulse(ctx);

        this.wetGain = ctx.createGain();
        this.wetGain.gain.value = 0.34;

        this.compressor = ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        this.compressor.knee.setValueAtTime(18, ctx.currentTime);
        this.compressor.ratio.setValueAtTime(3.5, ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        this.compressor.release.setValueAtTime(0.24, ctx.currentTime);

        this.masterGain = ctx.createGain();
        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 512;
        this.analyser.smoothingTimeConstant = 0.78;

        this.voiceBus.connect(this.warmShelf);
        this.warmShelf.connect(this.dryGain);
        this.dryGain.connect(this.compressor);

        this.warmShelf.connect(this.convolver);
        this.convolver.connect(this.wetGain);
        this.wetGain.connect(this.compressor);

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.analyser);
        this.analyser.connect(ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      this.syncFromRegistry();
      return this.ctx;
    } catch {
      return null;
    }
  }

  public getBus(): { ctx: AudioContext; bus: AudioNode } | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.voiceBus) return null;
    return { ctx, bus: this.voiceBus };
  }

  public getAnalyser(): AnalyserNode | null {
    this.ensureContext();
    return this.analyser;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public isMutedOrDisabled(): boolean {
    try {
      const tree = useRegistry.getState().tree;
      const regMuted = Number(getValue(tree, SIM_REG_PATH, 'Muted')?.data ?? 0) === 1;
      const mix = getLiveAudioMix();
      return regMuted || !mix.systemSoundsEnabled || mix.master * mix.system <= 0.001;
    } catch {
      return false;
    }
  }

  public setMasterVolume(vol0to1: number, muted = false): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      const clamped = muted ? 0 : Math.max(0, Math.min(1, vol0to1)) * 0.72;
      this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.02);
    } catch {
      /* ignore */
    }
  }

  public syncFromRegistry(): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      const tree = useRegistry.getState().tree;
      const regMuted = Number(getValue(tree, SIM_REG_PATH, 'Muted')?.data ?? 0) === 1;
      const mix = getLiveAudioMix();
      const muted = regMuted || !mix.systemSoundsEnabled;
      this.setMasterVolume(mix.master * mix.system, muted);
      try {
        const maxCh = this.ctx.destination.maxChannelCount || 2;
        this.ctx.destination.channelCount = mix.monoAudio ? 1 : Math.min(2, maxCh);
      } catch {
        /* ignore channelCount restrictions */
      }
      if (this.wetGain) {
        this.wetGain.gain.setTargetAtTime(mix.spatialSound ? 0.5 : 0.3, this.ctx.currentTime, 0.04);
      }
    } catch {
      /* ignore */
    }
  }

  public playPolyVoice(opts: StudioPolyVoiceOpts): void {
    if (this.isMutedOrDisabled()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.voiceBus) return;
    try {
      const start = ctx.currentTime + Math.max(0, opts.startOffset ?? 0);
      const dur = Math.max(0.025, opts.duration);
      const atk = Math.min(dur * 0.45, Math.max(0.002, opts.attack ?? 0.016));
      const peak = Math.max(0.0005, opts.peakGain ?? 0.18);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peak, start + atk);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      let outNode: AudioNode = env;
      if (opts.pan !== undefined && typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), start);
        env.connect(panner);
        outNode = panner;
      }
      outNode.connect(this.voiceBus);

      let entry: AudioNode = env;
      if (opts.lpCutoff) {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(opts.lpCutoff, start);
        if (opts.lpEndCutoff) {
          lp.frequency.exponentialRampToValueAtTime(Math.max(120, opts.lpEndCutoff), start + dur);
        }
        lp.Q.value = 0.85;
        lp.connect(entry);
        entry = lp;
      }
      if (opts.hpCutoff) {
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(opts.hpCutoff, start);
        hp.connect(entry);
        entry = hp;
      }

      const osc = ctx.createOscillator();
      osc.type = opts.type ?? 'sine';
      osc.frequency.setValueAtTime(opts.freq, start);
      if (opts.pitchEnd) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.pitchEnd), start + dur);
      }
      if (opts.detuneCents) {
        osc.detune.setValueAtTime(opts.detuneCents, start);
      }

      let mod: OscillatorNode | null = null;
      let modGain: GainNode | null = null;
      if (opts.fmRatio && opts.fmIndex) {
        mod = ctx.createOscillator();
        modGain = ctx.createGain();
        mod.type = 'sine';
        mod.frequency.setValueAtTime(opts.freq * opts.fmRatio, start);
        modGain.gain.setValueAtTime(opts.fmIndex, start);
        modGain.gain.exponentialRampToValueAtTime(0.8, start + dur * 0.85);
        mod.connect(modGain);
        modGain.connect(osc.frequency);
        mod.start(start);
        mod.stop(start + dur + 0.05);
      }

      osc.connect(entry);
      osc.start(start);
      osc.stop(start + dur + 0.06);
      osc.onended = () => {
        try {
          osc.disconnect();
          env.disconnect();
          outNode.disconnect();
          if (entry !== env) entry.disconnect();
          mod?.disconnect();
          modGain?.disconnect();
        } catch {
          /* ignore */
        }
      };
    } catch {
      /* ignore Web Audio exceptions */
    }
  }

  public playPadChord(
    freqs: number[],
    offset: number,
    duration: number,
    peak = 0.072,
    lpCutoff = 2600,
  ): void {
    freqs.forEach((f, idx) => {
      const spread = freqs.length > 1 ? (idx / (freqs.length - 1)) * 1.1 - 0.55 : 0;
      this.playPolyVoice({
        freq: f,
        startOffset: offset,
        duration,
        type: 'triangle',
        peakGain: peak,
        attack: Math.min(0.46, duration * 0.32),
        detuneCents: -7,
        lpCutoff,
        pan: spread * 0.7,
      });
      this.playPolyVoice({
        freq: f,
        startOffset: offset + 0.014,
        duration: duration * 1.03,
        type: 'sine',
        peakGain: peak * 0.88,
        attack: Math.min(0.5, duration * 0.34),
        detuneCents: 7,
        pan: -spread * 0.7,
      });
      this.playPolyVoice({
        freq: f * 0.5,
        startOffset: offset,
        duration: duration * 0.96,
        type: 'sawtooth',
        peakGain: peak * 0.24,
        attack: Math.min(0.52, duration * 0.38),
        lpCutoff: Math.min(1100, lpCutoff * 0.55),
        pan: 0,
      });
    });
  }

  public playCrystalBell(freq: number, offset: number, duration: number, peak = 0.17, pan = 0): void {
    this.playPolyVoice({
      freq,
      startOffset: offset,
      duration,
      type: 'sine',
      peakGain: peak,
      attack: 0.012,
      fmRatio: 2.0,
      fmIndex: 48,
      pan,
    });
    this.playPolyVoice({
      freq: freq * 2.0,
      startOffset: offset + 0.008,
      duration: duration * 0.58,
      type: 'sine',
      peakGain: peak * 0.3,
      attack: 0.008,
      detuneCents: -5,
      pan: -pan * 0.6,
    });
    this.playPolyVoice({
      freq: freq * 3.0,
      startOffset: offset + 0.015,
      duration: Math.min(0.55, duration * 0.36),
      type: 'sine',
      peakGain: peak * 0.12,
      attack: 0.006,
      detuneCents: 6,
      pan: pan * 0.4,
    });
  }

  public playElectricPianoVoice(freq: number, offset: number, duration: number, peak = 0.22, pan = 0): void {
    this.playPolyVoice({
      freq,
      startOffset: offset,
      duration,
      type: 'sine',
      peakGain: peak,
      attack: 0.01,
      pan,
    });
    this.playPolyVoice({
      freq,
      startOffset: offset,
      duration: duration * 0.88,
      type: 'triangle',
      peakGain: peak * 0.46,
      attack: 0.012,
      detuneCents: 4.5,
      lpCutoff: 3400,
      pan: -pan * 0.5,
    });
    this.playPolyVoice({
      freq: freq * 2.0,
      startOffset: offset,
      duration: Math.min(0.24, duration * 0.32),
      type: 'sine',
      peakGain: peak * 0.28,
      attack: 0.004,
      pan,
    });
  }

  public playMarimbaVoice(freq: number, offset: number, duration: number, peak = 0.2, pan = 0): void {
    this.playPolyVoice({
      freq,
      startOffset: offset,
      duration: Math.min(0.65, duration),
      type: 'sine',
      peakGain: peak,
      attack: 0.004,
      pan,
    });
    this.playPolyVoice({
      freq: freq * 4.0,
      startOffset: offset,
      duration: 0.065,
      type: 'triangle',
      peakGain: peak * 0.26,
      attack: 0.002,
      lpCutoff: 4600,
      pan,
    });
  }

  public playBrassFanfareVoice(freq: number, offset: number, duration: number, peak = 0.14, pan = 0): void {
    this.playPolyVoice({
      freq,
      startOffset: offset,
      duration,
      type: 'sawtooth',
      peakGain: peak,
      attack: 0.022,
      detuneCents: -6,
      lpCutoff: 3900,
      lpEndCutoff: 1400,
      pan,
    });
    this.playPolyVoice({
      freq,
      startOffset: offset + 0.008,
      duration,
      type: 'triangle',
      peakGain: peak * 0.85,
      attack: 0.018,
      detuneCents: 6,
      pan: -pan,
    });
  }

  public playPcSpeakerTone(freq: number, offset: number, duration: number, peak = 0.14): void {
    this.playPolyVoice({
      freq,
      startOffset: offset,
      duration,
      type: 'square',
      peakGain: peak,
      attack: 0.002,
      lpCutoff: 2900,
    });
  }

  public playPaperCrumple(era: StudioEraSoundId = 'xp'): void {
    if (this.isMutedOrDisabled()) return;
    const out = this.getBus();
    if (!out) return;
    try {
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const bursts = era === '1.0' ? 1 : era === '11' ? 2 : 3;
      const baseHz = era === '11' ? 1900 : era === 'vista' || era === '7' ? 1650 : 1350;
      for (let b = 0; b < bursts; b += 1) {
        const len = Math.max(1, Math.floor(ctx.sampleRate * (era === '11' ? 0.05 : 0.075)));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) {
          const pulse = Math.sin(i * 0.05) * 0.5 + 0.5;
          data[i] = (Math.random() * 2 - 1) * pulse * Math.exp(-i / (len * 0.45));
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = baseHz + b * 480;
        filter.Q.value = era === '11' ? 2.2 : 1.4;
        const g = ctx.createGain();
        g.gain.value = era === '11' ? 0.18 : 0.28;
        src.connect(filter);
        filter.connect(g);
        g.connect(bus);
        src.start(now + b * 0.052);
        src.onended = () => {
          try {
            src.disconnect();
            filter.disconnect();
            g.disconnect();
          } catch {
            /* ignore */
          }
        };
      }
    } catch {
      /* ignore */
    }
  }

  public playSoftClick(era: StudioEraSoundId = 'xp'): void {
    if (this.isMutedOrDisabled()) return;
    if (era === '1.0') {
      this.playPcSpeakerTone(980, 0, 0.018, 0.06);
      return;
    }
    if (era === 'vista' || era === '7') {
      this.playPolyVoice({ freq: 1480, pitchEnd: 740, duration: 0.032, type: 'sine', peakGain: 0.08, attack: 0.002 });
      return;
    }
    if (era === '8' || era === '10') {
      this.playMarimbaVoice(980, 0, 0.045, 0.09);
      return;
    }
    if (era === '11') {
      this.playElectricPianoVoice(660, 0, 0.05, 0.065);
      return;
    }
    const out = this.getBus();
    if (!out) return;
    try {
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * 0.016));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = era === '3.1' ? 1400 : 1950;
      filter.Q.value = 2.0;
      const g = ctx.createGain();
      g.gain.value = 0.26;
      src.connect(filter);
      filter.connect(g);
      g.connect(bus);
      src.start(now);
      src.onended = () => {
        try {
          src.disconnect();
          filter.disconnect();
          g.disconnect();
        } catch {
          /* ignore */
        }
      };
    } catch {
      /* ignore */
    }
  }
}

export const studioAudioDsp = new StudioAudioDsp();
