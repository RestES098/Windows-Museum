/**
 * Phase 6B-7: 60-Second, 10-Movement Zero-Silence Procedural Web Audio DSP Symphony Engine
 * - Dedicated acoustic movement for all 9 Windows eras (1.0 -> 11) + Collector's Finale.
 * - Orthogonal 3-stage gain topology:
 *   voice -> env -> [busGain (dry) + delaySend -> stereo feedback delay (wet)]
 *         -> pauseGateGain -> muteGain -> masterGain -> compressor -> destination.
 * - NEVER calls `ctx.suspend()` inside `pause()` so Pause -> Resume recovers audio
 *   synchronously with zero dropped voices and zero silent races (`ctx.close()` only in `dispose()`).
 * - Mathematical `0.45s` cue freshness window prevents audio pile-up after unmute or seek.
 * - Synchronous gesture unlock (`unlockSync`) + 1-sample silent buffer kick for iOS/Safari.
 * - 1.35s Dimensional Warp Portal breakthrough synth.
 * - Zero external audio files, zero Unicode emojis, zero raw dingbats.
 */

export type SymphonyAudioState = 'running' | 'suspended' | 'unavailable';

interface CueDef {
  id: string;
  atSec: number;
  fire: () => void;
}

export class IntroAudioSymphony {
  private static readonly CUE_FRESHNESS_WINDOW_SEC = 0.45;
  private ctx: AudioContext | null = null;
  private pauseGateGain: GainNode | null = null;
  private muteGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private busGain: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private fbL: GainNode | null = null;
  private fbR: GainNode | null = null;
  private voices: Array<{ src: AudioScheduledSourceNode; env: GainNode }> = [];
  private readonly maxVoices = 6;
  private lastSyncSec = 0;
  private triggeredCues: Set<string> = new Set();
  private cues: CueDef[] = [];
  private muted = false;
  private volume = 0.72;
  private disposed = false;
  private portalTriggered = false;
  private noiseBuffer: AudioBuffer | null = null;
  private isPausedState = false;
  private opSeq = 0;
  private duckTimer: number | null = null;

  constructor(initialMuted = false, initialVolume = 0.72) {
    this.muted = initialMuted;
    this.volume = Math.max(0, Math.min(1, initialVolume));
    this.cues = this.buildCueTable();
  }

  public init(): SymphonyAudioState {
    if (this.disposed) return 'unavailable';
    if (!this.ensureContext()) return 'unavailable';
    return this.getState();
  }

  public getState(): SymphonyAudioState {
    if (this.disposed || !this.ctx) return 'unavailable';
    return this.ctx.state === 'running' ? 'running' : 'suspended';
  }

  public resetPortalGuard(): void {
    this.portalTriggered = false;
    if (!this.disposed && this.ctx?.state === 'running') {
      this.syncGainsNow(0.035, true);
    }
  }

  public tryAutoStart(currentSec = 0): Promise<SymphonyAudioState> {
    if (this.disposed) return Promise.resolve('unavailable');
    if (!this.ensureContext() || !this.ctx) return Promise.resolve('unavailable');
    const seq = ++this.opSeq;
    this.lastSyncSec = currentSec;
    this.markPastCuesTriggered(currentSec);
    if (currentSec < 57.5) this.portalTriggered = false;

    if (this.ctx.state === 'running') {
      this.syncGainsNow(0.03, currentSec < 57.5);
      return Promise.resolve('running');
    }

    return new Promise<SymphonyAudioState>((resolve) => {
      let settled = false;
      const done = (st: SymphonyAudioState) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        if (seq === this.opSeq && !this.disposed && this.ctx && st === 'running') {
          this.syncGainsNow(0.03, currentSec < 57.5);
        }
        resolve(st);
      };
      const timer = window.setTimeout(() => {
        done(this.getState());
      }, 110);
      try {
        void this.ctx!
          .resume()
          .then(() => done(this.getState()))
          .catch(() => done(this.getState()));
      } catch {
        done(this.getState());
      }
    });
  }

  /**
   * Synchronously creates/resumes AudioContext and kicks a 1-sample silent buffer
   * inside the active DOM user gesture for iOS Safari / Chrome / Firefox compliance.
   */
  public unlockSync(currentSec?: number, forceUnmute = false): Promise<SymphonyAudioState> {
    if (this.disposed) return Promise.resolve('unavailable');
    if (!this.ensureContext() || !this.ctx) return Promise.resolve('unavailable');

    if (forceUnmute) {
      this.muted = false;
    }
    this.isPausedState = false;
    const seq = ++this.opSeq;
    this.clearDuckTimer();
    const sec = currentSec !== undefined ? currentSec : this.lastSyncSec;
    this.lastSyncSec = sec;

    // Fire 1-sample silent buffer + ctx.resume() synchronously inside gesture
    this.kickSilentBuffer();

    const finish = (): SymphonyAudioState => {
      if (seq !== this.opSeq || this.disposed || !this.ctx) return this.getState();
      this.flushAllVoicesNow(false);
      this.markPastCuesTriggered(sec);
      if (sec < 57.5) this.portalTriggered = false;
      this.restoreDelayPath();
      this.syncGainsNow(0.03, sec < 57.5);
      if (!this.muted && !this.isPausedState && this.ctx.state === 'running' && sec > 0.25 && sec < 58.65) {
        this.playSeekAnchorChord(sec);
      }
      return this.getState();
    };

    if (this.ctx.state === 'running') {
      return Promise.resolve(finish());
    }

    try {
      return this.ctx
        .resume()
        .then(() => finish())
        .catch(() => this.getState());
    } catch {
      return Promise.resolve(this.getState());
    }
  }

  public unlock(currentSec?: number): Promise<SymphonyAudioState> {
    return this.unlockSync(currentSec, false);
  }

  public setMuted(muted: boolean, currentSec?: number): void {
    if (this.muted === muted) return;
    this.muted = muted;
    if (muted) {
      this.opSeq++;
      this.flushAllVoicesNow(false);
      this.syncGainsNow(0.025, false);
      return;
    }
    const sec = currentSec !== undefined ? currentSec : this.lastSyncSec;
    this.lastSyncSec = sec;
    if (!this.isPausedState && this.ctx && this.ctx.state === 'running') {
      this.opSeq++;
      this.flushAllVoicesNow(false);
      this.markPastCuesTriggered(sec);
      if (sec < 57.5) this.portalTriggered = false;
      this.restoreDelayPath();
      this.syncGainsNow(0.03, sec < 57.5);
      if (sec > 0.25 && sec < 58.65) {
        this.playSeekAnchorChord(sec);
      }
    }
  }

  public setVolume(vol01: number): void {
    this.volume = Math.max(0, Math.min(1, vol01));
    if (this.ctx && !this.disposed) {
      this.syncGainsNow(0.03, false);
    }
  }

  public updateTime(sec: number): void {
    this.lastSyncSec = sec;
    if (this.isPausedState || this.disposed || !this.ctx || this.ctx.state !== 'running' || this.muted) {
      return;
    }
    for (const cue of this.cues) {
      if (this.triggeredCues.has(cue.id)) continue;
      if (sec < cue.atSec) continue;
      if (sec - cue.atSec <= IntroAudioSymphony.CUE_FRESHNESS_WINDOW_SEC) {
        this.triggeredCues.add(cue.id);
        cue.fire();
      } else {
        // Skip stale cues silently to guarantee 0% pile-up cacophony
        this.triggeredCues.add(cue.id);
      }
    }
  }

  public seekTo(sec: number, silent = false): void {
    this.opSeq++;
    this.lastSyncSec = sec;
    if (sec < 57.5) this.portalTriggered = false;
    this.flushAllVoicesNow(false);
    this.markPastCuesTriggered(sec);
    if (!silent && !this.isPausedState && !this.disposed && this.ctx && this.ctx.state === 'running' && !this.muted && sec < 58.65) {
      this.restoreDelayPath();
      this.syncGainsNow(0.03, sec < 57.5);
      if (sec > 0.25) {
        this.playSeekAnchorChord(sec);
      }
    }
  }

  public pause(): void {
    this.opSeq++;
    this.isPausedState = true;
    this.clearDuckTimer();
    if (!this.ctx || this.disposed) return;

    this.flushAllVoicesNow(false);
    try {
      const now = this.ctx.currentTime;
      if (this.pauseGateGain) {
        const cur = Math.max(0.0001, Math.min(1.0, this.pauseGateGain.gain.value));
        this.pauseGateGain.gain.cancelScheduledValues(now);
        this.pauseGateGain.gain.setValueAtTime(cur, now);
        this.pauseGateGain.gain.linearRampToValueAtTime(0.0001, now + 0.025);
      }
      if (this.fbL) {
        this.fbL.gain.cancelScheduledValues(now);
        this.fbL.gain.setValueAtTime(Math.max(0.0001, this.fbL.gain.value), now);
        this.fbL.gain.linearRampToValueAtTime(0.0001, now + 0.025);
      }
      if (this.fbR) {
        this.fbR.gain.cancelScheduledValues(now);
        this.fbR.gain.setValueAtTime(Math.max(0.0001, this.fbR.gain.value), now);
        this.fbR.gain.linearRampToValueAtTime(0.0001, now + 0.025);
      }
    } catch {
      /* ignore pause ramp error */
    }
  }

  public resume(currentSec?: number): void {
    const seq = ++this.opSeq;
    this.isPausedState = false;
    this.clearDuckTimer();
    if (!this.ctx || this.disposed) return;

    const sec = currentSec !== undefined ? currentSec : this.lastSyncSec;
    this.lastSyncSec = sec;

    const completeResume = () => {
      if (seq !== this.opSeq || this.isPausedState || this.disposed || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      this.flushAllVoicesNow(false);
      this.markPastCuesTriggered(sec);
      if (sec < 57.5) this.portalTriggered = false;
      this.restoreDelayPath();
      this.syncGainsNow(0.03, sec < 57.5);
      if (!this.muted && sec > 0.25 && sec < 58.65) {
        this.playSeekAnchorChord(sec);
      }
    };

    if (this.ctx.state === 'running') {
      completeResume();
      return;
    }

    // Fallback only if browser/OS externally suspended the context (e.g. phone lock)
    try {
      this.kickSilentBuffer();
      void this.ctx.resume().then(completeResume).catch(() => {});
    } catch {
      /* ignore resume error */
    }
  }

  public fadeOutAndStop(ms = 750): void {
    if (!this.ctx || !this.masterGain || this.disposed) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.08, ms / 1000);
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    } catch {
      /* ignore ramp error */
    }
  }

  public triggerPortalBreakthrough(durationSec = 1.35): void {
    if (this.portalTriggered || this.disposed || this.muted || this.isPausedState) return;
    if (!this.ctx || this.ctx.state !== 'running' || !this.busGain || !this.delaySend) return;
    this.portalTriggered = true;

    const now = this.ctx.currentTime;
    const dur = Math.max(0.35, durationSec);

    // Ensure all orthogonal stages are open before the portal swell fades down
    this.restoreDelayPath();
    this.syncGainsNow(0.02, true);

    // 1. Deep resonant sub-bass portal swell (55Hz -> 116Hz -> 42Hz)
    this.playTone({
      freq: 55,
      endFreq: 116,
      type: 'sine',
      attack: dur * 0.24,
      duration: dur * 0.6,
      gain: 0.21,
      filterHz: 240,
    });
    this.playTone({
      freq: 116,
      endFreq: 42,
      type: 'triangle',
      delay: dur * 0.36,
      attack: dur * 0.08,
      duration: dur * 0.6,
      gain: 0.16,
      filterHz: 280,
    });

    // 2. Silky swept bandpass noise air-whoosh (pre-cached 1.5s buffer)
    try {
      if (!this.noiseBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 1.5);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.6;
      bp.frequency.setValueAtTime(240, now);
      bp.frequency.exponentialRampToValueAtTime(3600, now + dur * 0.46);
      bp.frequency.exponentialRampToValueAtTime(520, now + dur);

      const nEnv = this.ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(0.16, now + dur * 0.34);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const nSend = this.ctx.createGain();
      nSend.gain.value = 0.65;

      nSrc.connect(bp);
      bp.connect(nEnv);
      nEnv.connect(this.busGain);
      nEnv.connect(nSend);
      nSend.connect(this.delaySend);

      this.trackVoice(nSrc, nEnv);
      nSrc.start(now);
      nSrc.stop(now + dur + 0.06);
    } catch {
      /* noise whoosh optional */
    }

    // 3. Upward crystalline shimmer arpeggio
    this.playArp(
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0],
      dur * 0.072,
      dur * 0.62,
      0.056,
      'sine',
      0.9,
    );

    this.fadeOutAndStop(Math.round(dur * 1000));
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.opSeq++;
    this.clearDuckTimer();
    this.noiseBuffer = null;
    this.stopAllSourcesImmediate();
    if (this.ctx) {
      const ctx = this.ctx;
      this.ctx = null;
      this.pauseGateGain = null;
      this.muteGain = null;
      this.masterGain = null;
      this.busGain = null;
      this.delaySend = null;
      this.fbL = null;
      this.fbR = null;
      try {
        void ctx.close().catch(() => {});
      } catch {
        /* ignore close error */
      }
    }
  }

  private clearDuckTimer(): void {
    if (this.duckTimer !== null) {
      window.clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
  }

  private markPastCuesTriggered(sec: number): void {
    this.triggeredCues.clear();
    for (const cue of this.cues) {
      if (cue.atSec < sec - 0.05) {
        this.triggeredCues.add(cue.id);
      }
    }
  }

  private kickSilentBuffer(): void {
    if (!this.ctx || this.disposed) return;
    try {
      const buf = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
      src.onended = () => {
        try {
          src.disconnect();
        } catch {
          /* ignore */
        }
      };
      src.start(0);
    } catch {
      /* ignore silent buffer kick errors */
    }
  }

  private ensureContext(): boolean {
    if (this.ctx) return true;
    if (typeof window === 'undefined') return false;
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxCtor) return false;
    try {
      const ctx = new AudioCtxCtor();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.01;
      comp.release.value = 0.2;

      const pauseGateGain = ctx.createGain();
      pauseGateGain.gain.value = this.isPausedState ? 0.0001 : 1.0;

      const muteGain = ctx.createGain();
      muteGain.gain.value = this.muted ? 0.0001 : Math.max(0.0001, this.volume * 0.62);

      const masterGain = ctx.createGain();
      masterGain.gain.value = 1.0;

      const busGain = ctx.createGain();
      busGain.gain.value = 1.0;

      // Stereo lush feedback delay / reverb tail routed strictly THROUGH pauseGateGain
      const delaySend = ctx.createGain();
      delaySend.gain.value = 0.34;
      const delayL = ctx.createDelay(1.0);
      const delayR = ctx.createDelay(1.0);
      delayL.delayTime.value = 0.21;
      delayR.delayTime.value = 0.29;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      const fbL = ctx.createGain();
      const fbR = ctx.createGain();
      fbL.gain.value = 0.32;
      fbR.gain.value = 0.32;

      busGain.connect(pauseGateGain);
      busGain.connect(delaySend);
      delaySend.connect(delayL);
      delaySend.connect(delayR);
      delayL.connect(lp);
      delayR.connect(lp);
      lp.connect(pauseGateGain);
      lp.connect(fbL);
      lp.connect(fbR);
      fbL.connect(delayR);
      fbR.connect(delayL);

      pauseGateGain.connect(muteGain);
      muteGain.connect(masterGain);
      masterGain.connect(comp);
      comp.connect(ctx.destination);

      this.ctx = ctx;
      this.pauseGateGain = pauseGateGain;
      this.muteGain = muteGain;
      this.masterGain = masterGain;
      this.busGain = busGain;
      this.delaySend = delaySend;
      this.fbL = fbL;
      this.fbR = fbR;
      return true;
    } catch {
      return false;
    }
  }

  private restoreDelayPath(): void {
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.delaySend) {
        this.delaySend.gain.cancelScheduledValues(now);
        this.delaySend.gain.setValueAtTime(Math.max(0.0001, Math.min(1.0, this.delaySend.gain.value)), now);
        this.delaySend.gain.linearRampToValueAtTime(0.34, now + 0.025);
      }
      if (this.fbL) {
        this.fbL.gain.cancelScheduledValues(now);
        this.fbL.gain.setValueAtTime(Math.max(0.0001, Math.min(1.0, this.fbL.gain.value)), now);
        this.fbL.gain.linearRampToValueAtTime(0.32, now + 0.025);
      }
      if (this.fbR) {
        this.fbR.gain.cancelScheduledValues(now);
        this.fbR.gain.setValueAtTime(Math.max(0.0001, Math.min(1.0, this.fbR.gain.value)), now);
        this.fbR.gain.linearRampToValueAtTime(0.32, now + 0.025);
      }
    } catch {
      /* ignore delay restore error */
    }
  }

  private syncGainsNow(rampSec = 0.03, restoreMaster = false): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.005, rampSec);
    try {
      if (this.pauseGateGain) {
        const curP = Math.max(0.0001, Math.min(1.0, this.pauseGateGain.gain.value));
        const tgtP = this.isPausedState ? 0.0001 : 1.0;
        this.pauseGateGain.gain.cancelScheduledValues(now);
        this.pauseGateGain.gain.setValueAtTime(curP, now);
        this.pauseGateGain.gain.linearRampToValueAtTime(tgtP, now + dur);
      }
      if (this.muteGain) {
        const curM = Math.max(0.0001, Math.min(1.0, this.muteGain.gain.value));
        const tgtM = this.muted ? 0.0001 : Math.max(0.0001, this.volume * 0.62);
        this.muteGain.gain.cancelScheduledValues(now);
        this.muteGain.gain.setValueAtTime(curM, now);
        this.muteGain.gain.linearRampToValueAtTime(tgtM, now + dur);
      }
      if (restoreMaster && this.masterGain) {
        const curMs = Math.max(0.0001, Math.min(1.0, this.masterGain.gain.value));
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(curMs, now);
        this.masterGain.gain.linearRampToValueAtTime(1.0, now + dur);
      }
    } catch {
      /* ignore gain error */
    }
  }

  private flushAllVoicesNow(duckDelay = false): void {
    if (!this.ctx) {
      this.voices = [];
      return;
    }
    const old = this.voices;
    this.voices = [];
    const now = this.ctx.currentTime;
    for (const v of old) {
      try {
        v.src.onended = () => {
          try {
            v.src.disconnect();
            v.env.disconnect();
          } catch {
            /* already disconnected */
          }
        };
        v.env.gain.cancelScheduledValues(now);
        v.env.gain.setValueAtTime(Math.max(0.0001, v.env.gain.value), now);
        v.env.gain.linearRampToValueAtTime(0.0001, now + 0.025);
        v.src.stop(now + 0.03);
      } catch {
        /* already stopped */
      }
    }
    if (duckDelay && this.delaySend) {
      this.clearDuckTimer();
      try {
        this.delaySend.gain.cancelScheduledValues(now);
        this.delaySend.gain.setTargetAtTime(0.0001, now, 0.01);
        const seq = this.opSeq;
        this.duckTimer = window.setTimeout(() => {
          this.duckTimer = null;
          if (seq !== this.opSeq || this.disposed || !this.ctx || !this.delaySend || this.isPausedState) return;
          this.delaySend.gain.cancelScheduledValues(this.ctx.currentTime);
          this.delaySend.gain.setTargetAtTime(0.34, this.ctx.currentTime, 0.02);
        }, 35);
      } catch {
        /* ignore send duck error */
      }
    }
  }

  private stopAllSourcesImmediate(): void {
    const old = this.voices;
    this.voices = [];
    for (const v of old) {
      try {
        v.src.onended = null;
        v.src.stop();
        v.src.disconnect();
        v.env.disconnect();
      } catch {
        /* already stopped */
      }
    }
  }

  private enforceVoiceCap(): void {
    if (!this.ctx) return;
    while (this.voices.length >= this.maxVoices) {
      const oldest = this.voices.shift();
      if (!oldest) break;
      try {
        const now = this.ctx.currentTime;
        oldest.src.onended = () => {
          try {
            oldest.src.disconnect();
            oldest.env.disconnect();
          } catch {
            /* already disconnected */
          }
        };
        oldest.env.gain.cancelScheduledValues(now);
        oldest.env.gain.setValueAtTime(Math.max(0.0001, oldest.env.gain.value), now);
        oldest.env.gain.linearRampToValueAtTime(0.0001, now + 0.015);
        oldest.src.stop(now + 0.018);
      } catch {
        /* already stopped */
      }
    }
  }

  private trackVoice(src: AudioScheduledSourceNode, env: GainNode): void {
    const entry = { src, env };
    this.voices.push(entry);
    src.onended = () => {
      const idx = this.voices.indexOf(entry);
      if (idx >= 0) this.voices.splice(idx, 1);
      try {
        src.disconnect();
        env.disconnect();
      } catch {
        /* already disconnected */
      }
    };
  }

  private playTone(opts: {
    freq: number;
    endFreq?: number;
    type?: OscillatorType;
    delay?: number;
    attack?: number;
    duration: number;
    gain: number;
    filterHz?: number;
    send?: number;
  }): void {
    if (
      this.disposed ||
      this.muted ||
      this.isPausedState ||
      !this.ctx ||
      this.ctx.state !== 'running' ||
      !this.busGain ||
      !this.delaySend
    ) {
      return;
    }
    this.enforceVoiceCap();
    const now = this.ctx.currentTime + (opts.delay ?? 0);
    const osc = this.ctx.createOscillator();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.freq, now);
    if (opts.endFreq && opts.endFreq !== opts.freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), now + opts.duration);
    }

    const env = this.ctx.createGain();
    const atk = opts.attack ?? 0.025;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(Math.max(0.0002, opts.gain), now + atk);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(atk + 0.05, opts.duration));

    let chain: AudioNode = osc;
    if (opts.filterHz) {
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(opts.filterHz, now);
      chain.connect(flt);
      chain = flt;
    }

    chain.connect(env);
    env.connect(this.busGain);
    if (opts.send && opts.send > 0) {
      const sg = this.ctx.createGain();
      sg.gain.value = opts.send;
      env.connect(sg);
      sg.connect(this.delaySend);
    }

    this.trackVoice(osc, env);
    osc.start(now);
    osc.stop(now + opts.duration + 0.08);
  }

  private playPadChord(
    freqs: number[],
    duration: number,
    peakGain: number,
    filterHz = 1150,
    type: OscillatorType = 'triangle',
  ): void {
    freqs.forEach((f, idx) => {
      this.playTone({
        freq: f,
        type,
        delay: idx * 0.032,
        attack: Math.min(1.0, duration * 0.24),
        duration,
        gain: peakGain / Math.max(1, freqs.length * 0.72),
        filterHz,
        send: 0.56,
      });
    });
  }

  private playArp(
    freqs: number[],
    stepSec: number,
    durEach: number,
    gain: number,
    type: OscillatorType = 'sine',
    send = 0.72,
  ): void {
    freqs.forEach((f, i) => {
      this.playTone({
        freq: f,
        type,
        delay: i * stepSec,
        attack: 0.015,
        duration: durEach,
        gain,
        filterHz: 3200,
        send,
      });
    });
  }

  private playSeekAnchorChord(sec: number): void {
    if (sec < 5.5) {
      this.playTone({ freq: 800, type: 'square', duration: 0.14, gain: 0.08, filterHz: 1800 });
    } else if (sec < 11.0) {
      this.playPadChord([261.63, 329.63, 392.0], 2.2, 0.14, 1550, 'triangle');
    } else if (sec < 17.0) {
      this.playPadChord([155.56, 233.08, 392.0], 2.5, 0.16, 1150, 'sine');
    } else if (sec < 23.5) {
      this.playPadChord([196.0, 293.66, 493.88, 587.33], 2.6, 0.15, 1900, 'sine');
    } else if (sec < 29.5) {
      this.playPadChord([164.81, 246.94, 415.3], 2.7, 0.15, 1750, 'sine');
    } else if (sec < 35.5) {
      this.playPadChord([220.0, 329.63, 523.25], 2.7, 0.15, 2100, 'sine');
    } else if (sec < 41.0) {
      this.playPadChord([146.83, 220.0, 369.99], 2.2, 0.14, 1300, 'triangle');
    } else if (sec < 46.5) {
      this.playPadChord([196.0, 293.66, 587.33], 2.6, 0.15, 1950, 'triangle');
    } else if (sec < 53.0) {
      this.playPadChord([130.81, 196.0, 329.63, 493.88], 2.8, 0.16, 1650, 'sine');
    } else {
      this.playPadChord([130.81, 196.0, 329.63, 523.25], 3.8, 0.2, 2300, 'triangle');
    }
  }

  private buildCueTable(): CueDef[] {
    return [
      // ACT 1 (0.0s - 5.5s): 1985 Windows 1.0 — POST Beep & Phosphor Drone
      {
        id: 'a1-post',
        atSec: 0.12,
        fire: () => {
          this.playTone({ freq: 800, type: 'square', duration: 0.15, gain: 0.11, filterHz: 2000 });
          this.playTone({ freq: 60, type: 'sawtooth', duration: 4.9, attack: 0.45, gain: 0.038, filterHz: 150 });
          this.playTone({ freq: 120, type: 'sine', duration: 4.8, attack: 0.5, gain: 0.028 });
        },
      },
      {
        id: 'a1-floppy1',
        atSec: 1.3,
        fire: () => {
          [0, 0.1, 0.21].forEach((d, idx) => {
            this.playTone({
              freq: idx % 2 === 0 ? 185 : 152,
              endFreq: 90,
              type: 'square',
              delay: d,
              attack: 0.004,
              duration: 0.055,
              gain: 0.052,
              filterHz: 640,
            });
          });
        },
      },
      {
        id: 'a1-floppy2',
        atSec: 2.8,
        fire: () => {
          [0, 0.095, 0.2, 0.32].forEach((d, idx) => {
            this.playTone({
              freq: idx % 2 === 0 ? 210 : 168,
              endFreq: 85,
              type: 'square',
              delay: d,
              attack: 0.004,
              duration: 0.05,
              gain: 0.048,
              filterHz: 700,
            });
          });
        },
      },
      {
        id: 'a1-swell',
        atSec: 4.3,
        fire: () => {
          this.playPadChord([130.81, 196.0, 261.63], 2.0, 0.12, 920, 'triangle');
        },
      },

      // ACT 2 (5.5s - 11.0s): 1992 Windows 3.1 — 16-Bit AdLib/FM Brass-Bell TADA
      {
        id: 'a2-tada',
        atSec: 5.6,
        fire: () => {
          this.playPadChord([261.63, 329.63, 392.0, 523.25], 2.9, 0.17, 1850, 'sawtooth');
          this.playArp([523.25, 659.25, 783.99, 1046.5], 0.07, 1.15, 0.068, 'triangle', 0.65);
        },
      },
      {
        id: 'a2-arp1',
        atSec: 7.4,
        fire: () => {
          this.playArp([392.0, 493.88, 587.33, 783.99], 0.13, 1.0, 0.062, 'sine', 0.72);
        },
      },
      {
        id: 'a2-arp2',
        atSec: 9.3,
        fire: () => {
          this.playPadChord([293.66, 369.99, 440.0, 587.33], 2.4, 0.15, 1550, 'triangle');
          this.playArp([587.33, 739.99, 880.0], 0.15, 1.1, 0.052, 'sine', 0.7);
        },
      },

      // ACT 3 (11.0s - 17.0s): 1995-98 Windows 95 / 98 SE — Warm Analog Pad & Ping
      {
        id: 'a3-pad',
        atSec: 11.1,
        fire: () => {
          this.playPadChord([155.56, 233.08, 293.66, 349.23, 392.0], 4.2, 0.19, 1200, 'triangle');
        },
      },
      {
        id: 'a3-bells',
        atSec: 13.0,
        fire: () => {
          this.playArp([466.16, 587.33, 622.25, 783.99, 932.33], 0.17, 1.5, 0.064, 'sine', 0.8);
        },
      },
      {
        id: 'a3-ping',
        atSec: 15.0,
        fire: () => {
          this.playPadChord([174.61, 261.63, 329.63, 440.0], 2.8, 0.16, 1300, 'sine');
          this.playTone({ freq: 1174.66, type: 'sine', duration: 1.25, gain: 0.055, send: 0.85 });
        },
      },

      // ACT 4 (17.0s - 23.5s): 2001 Windows XP — Sunlit Major-9th & Harp Flourish
      {
        id: 'a4-pad',
        atSec: 17.1,
        fire: () => {
          this.playPadChord([196.0, 293.66, 392.0, 493.88, 587.33], 5.1, 0.2, 1850, 'sine');
        },
      },
      {
        id: 'a4-harp',
        atSec: 18.3,
        fire: () => {
          this.playArp([392.0, 493.88, 587.33, 739.99, 880.0, 987.77], 0.13, 1.75, 0.064, 'triangle', 0.78);
        },
      },
      {
        id: 'a4-echo',
        atSec: 20.9,
        fire: () => {
          this.playArp([783.99, 987.77, 1174.66], 0.22, 2.0, 0.05, 'sine', 0.9);
        },
      },

      // ACT 5 (23.5s - 29.5s): 2007 Windows Vista — Emerald Glass-Marimba & Aero Choir
      {
        id: 'a5-marimba',
        atSec: 23.6,
        fire: () => {
          this.playPadChord([164.81, 246.94, 329.63, 415.3], 4.2, 0.17, 1550, 'sine');
          this.playArp([659.25, 783.99, 987.77, 1318.51, 987.77], 0.15, 1.05, 0.06, 'sine', 0.85);
        },
      },
      {
        id: 'a5-choir',
        atSec: 25.8,
        fire: () => {
          this.playPadChord([196.0, 293.66, 392.0, 493.88, 659.25], 3.4, 0.18, 2100, 'triangle');
        },
      },
      {
        id: 'a5-ping',
        atSec: 27.8,
        fire: () => {
          this.playArp([783.99, 987.77, 1318.51], 0.14, 1.35, 0.048, 'sine', 0.88);
        },
      },

      // ACT 6 (29.5s - 35.5s): 2009 Windows 7 — Sapphire Harmony Progression
      {
        id: 'a6-sapphire',
        atSec: 29.6,
        fire: () => {
          this.playPadChord([220.0, 329.63, 440.0, 523.25, 659.25], 4.4, 0.18, 2200, 'sine');
        },
      },
      {
        id: 'a6-chimes',
        atSec: 31.4,
        fire: () => {
          this.playArp([523.25, 783.99, 1046.5, 1174.66, 1318.51], 0.17, 1.85, 0.06, 'sine', 0.9);
        },
      },
      {
        id: 'a6-uplift',
        atSec: 33.5,
        fire: () => {
          this.playPadChord([174.61, 261.63, 392.0, 523.25], 2.5, 0.16, 1950, 'triangle');
        },
      },

      // ACT 7 (35.5s - 41.0s): 2012-13 Windows 8 & 8.1 — Geometric Synth-Pulse & Tile Plucks
      {
        id: 'a7-bass',
        atSec: 35.6,
        fire: () => {
          this.playTone({ freq: 73.42, type: 'sawtooth', duration: 5.2, attack: 0.22, gain: 0.085, filterHz: 340 });
          this.playPadChord([146.83, 220.0, 293.66, 369.99], 3.8, 0.15, 1300, 'triangle');
        },
      },
      {
        id: 'a7-p1',
        atSec: 36.1,
        fire: () => this.playArp([440, 587.33], 0.11, 0.5, 0.072, 'triangle', 0.55),
      },
      {
        id: 'a7-p2',
        atSec: 37.1,
        fire: () => this.playArp([523.25, 659.25], 0.11, 0.5, 0.072, 'triangle', 0.55),
      },
      {
        id: 'a7-p3',
        atSec: 38.1,
        fire: () => this.playArp([587.33, 880], 0.11, 0.58, 0.074, 'triangle', 0.6),
      },
      {
        id: 'a7-p4',
        atSec: 39.1,
        fire: () => this.playArp([659.25, 987.77], 0.11, 0.72, 0.075, 'sine', 0.68),
      },
      {
        id: 'a7-p5',
        atSec: 40.0,
        fire: () => this.playArp([783.99, 1046.5], 0.1, 0.8, 0.068, 'sine', 0.72),
      },

      // ACT 8 (41.0s - 46.5s): 2015 Windows 10 — Expansive Hero Synth Swells
      {
        id: 'a8-hero',
        atSec: 41.1,
        fire: () => {
          this.playPadChord([196.0, 293.66, 392.0, 587.33], 4.4, 0.19, 2000, 'triangle');
        },
      },
      {
        id: 'a8-sub',
        atSec: 42.6,
        fire: () => {
          this.playTone({ freq: 65.41, endFreq: 73.42, type: 'sine', attack: 0.35, duration: 3.4, gain: 0.14 });
          this.playArp([392.0, 493.88, 783.99], 0.24, 1.5, 0.055, 'sine', 0.78);
        },
      },
      {
        id: 'a8-bloom',
        atSec: 44.3,
        fire: () => {
          this.playPadChord([220.0, 329.63, 493.88, 659.25], 2.5, 0.16, 2250, 'sine');
        },
      },

      // ACT 9 (46.5s - 53.0s): 2021-26 Windows 11 — Spatial Fluent 2 Bed & Riser
      {
        id: 'a9-bed',
        atSec: 46.6,
        fire: () => {
          this.playPadChord([130.81, 196.0, 261.63, 329.63, 493.88], 5.6, 0.2, 1650, 'sine');
        },
      },
      {
        id: 'a9-riser',
        atSec: 50.0,
        fire: () => {
          this.playTone({
            freq: 220,
            endFreq: 880,
            type: 'triangle',
            attack: 0.4,
            duration: 2.85,
            gain: 0.068,
            filterHz: 2450,
            send: 0.8,
          });
          this.playTone({
            freq: 329.63,
            endFreq: 1318.51,
            type: 'sine',
            attack: 0.55,
            duration: 2.8,
            gain: 0.052,
            send: 0.85,
          });
          this.playArp(
            [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51],
            0.42,
            1.25,
            0.052,
            'sine',
            0.85,
          );
        },
      },

      // ACT 10 (53.0s - 60.0s): Serene Stillness (53.0-53.55s) -> Grand Collector's Chord -> Warp
      {
        id: 'a10-finale',
        atSec: 53.55,
        fire: () => {
          this.playTone({ freq: 65.41, type: 'sine', attack: 0.12, duration: 5.5, gain: 0.19 });
          this.playPadChord([130.81, 196.0, 261.63, 329.63, 392.0, 493.88], 5.2, 0.24, 2400, 'triangle');
          this.playArp(
            [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98],
            0.14,
            3.5,
            0.058,
            'sine',
            0.92,
          );
        },
      },
      {
        id: 'a10-dissolve-fade',
        atSec: 58.65,
        fire: () => {
          this.triggerPortalBreakthrough(1.35);
        },
      },
    ];
  }
}
