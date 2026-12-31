/**
 * Phase 5G-1: Unified Studio-Grade Windows Sound Engine (`soundEngine.ts`)
 * - Preserves 100% of existing exported names & signatures while routing all
 *   system events through the new `studioAudioDsp` Hall Reverb + Compressor bus.
 */
import { type EraSoundId, type SoundEventKey, microsoftAudioEngine } from './microsoftAudioEngine';
import { studioAudioDsp } from './studioAudioDsp';

export interface SynthTrackMeta {
  id: number;
  title: string;
  artist: string;
  eraTag: string;
  bpm: number;
}

export const SYNTH_TRACKS: SynthTrackMeta[] = [
  { id: 0, title: 'CANYON.MID (Passport Synth)', artist: 'Windows 3.1 / 95 FM', eraTag: '1992', bpm: 124 },
  { id: 1, title: 'Bliss Horizon (Ambient Pad)', artist: 'Luna Soundscape', eraTag: '2001', bpm: 92 },
  { id: 2, title: 'Sun Valley Lo-Fi Groove', artist: 'Fluent Audio Lab', eraTag: '2024', bpm: 84 },
];

class ProceduralSoundEngine {
  private trackTimer: number | null = null;
  private playingTrackId: number | null = null;
  private stepIdx = 0;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;

  public syncVolume(): void {
    studioAudioDsp.syncFromRegistry();
  }

  public unlock(): void {
    studioAudioDsp.unlock();
  }

  public getAnalyser(): AnalyserNode | null {
    return studioAudioDsp.getAnalyser();
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'sine',
    peakGain = 0.25,
  ): void {
    studioAudioDsp.playPolyVoice({
      freq,
      startOffset,
      duration,
      type,
      peakGain,
      attack: 0.014,
    });
  }

  public playEvent(event: SoundEventKey, era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playEvent(event, era, ignoreOverride);
  }

  public playStartupChime(era: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playStartupChime(era, ignoreOverride);
  }

  public playShutdownChime(era: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playShutdownChime(era, ignoreOverride);
  }

  public playLogon(era: EraSoundId = 'xp', ignoreOverride = false): void {
    microsoftAudioDspEnsure();
    microsoftAudioEngine.playLogon(era, ignoreOverride);
  }

  public playLogoff(era: EraSoundId = 'xp', ignoreOverride = false): void {
    microsoftAudioEngine.playLogoff(era, ignoreOverride);
  }

  public playVolumeDing(era: EraSoundId = 'xp', ignoreOverride = false): void {
    microsoftAudioEngine.playVolumeDing(era, ignoreOverride);
  }

  public playAsterisk(era: EraSoundId = 'xp', ignoreOverride = false): void {
    microsoftAudioEngine.playVolumeDing(era, ignoreOverride);
  }

  public playExclamation(era: EraSoundId = 'xp', ignoreOverride = false): void {
    microsoftAudioEngine.playExclamation(era, ignoreOverride);
  }

  public playError(): void {
    microsoftAudioEngine.playErrorStop('xp');
  }

  public playErrorStop(era: EraSoundId = 'xp', ignoreOverride = false): void {
    microsoftAudioEngine.playErrorStop(era, ignoreOverride);
  }

  public playCriticalStop(era: EraSoundId = 'xp', ignoreOverride = false): void {
    microsoftAudioEngine.playCriticalStop(era, ignoreOverride);
  }

  public playDing(): void {
    microsoftAudioEngine.playVolumeDing('xp');
  }

  public playUAC(): void {
    studioAudioDsp.playCrystalBell(783.99, 0, 0.24, 0.2, -0.15);
    studioAudioDsp.playCrystalBell(523.25, 0.14, 0.44, 0.21, 0.15);
  }

  public playRecycle(era?: EraSoundId): void {
    microsoftAudioEngine.playRecycleCrunch(era);
  }

  public playRecycleCrunch(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playRecycleCrunch(era, ignoreOverride);
  }

  public playPaperCrumple(era?: EraSoundId): void {
    microsoftAudioEngine.playRecycleCrunch(era);
  }

  public playUsbInsert(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playUsbInsert(era, ignoreOverride);
  }

  public playUsbConnect(era?: EraSoundId): void {
    microsoftAudioEngine.playUsbInsert(era);
  }

  public playUsbRemove(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playUsbRemove(era, ignoreOverride);
  }

  public playUsbDisconnect(era?: EraSoundId): void {
    microsoftAudioEngine.playUsbRemove(era);
  }

  public playExplorerClick(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playExplorerClick(era, ignoreOverride);
  }

  public playNavClick(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playNavClick(era, ignoreOverride);
  }

  public playClick(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playExplorerClick(era, ignoreOverride);
  }

  public playBalloonPop(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playBalloonPop(era, ignoreOverride);
  }

  public playNotification(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playNotification(era, ignoreOverride);
  }

  public playWindowOpen(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playWindowOpen(era, ignoreOverride);
  }

  public playWindowMinimize(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playWindowMinimize(era, ignoreOverride);
  }

  public playWindowMaximize(era?: EraSoundId, ignoreOverride = false): void {
    microsoftAudioEngine.playWindowMaximize(era, ignoreOverride);
  }

  public playDegauss(): void {
    const out = studioAudioDsp.getBus();
    if (!out) return;
    try {
      const { ctx, bus } = out;
      const now = ctx.currentTime;
      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'sawtooth';
      thump.frequency.setValueAtTime(95, now);
      thump.frequency.exponentialRampToValueAtTime(36, now + 0.45);
      tg.gain.setValueAtTime(0.42, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      thump.connect(tg);
      tg.connect(bus);
      thump.start(now);
      thump.stop(now + 0.58);
      thump.onended = () => {
        try { thump.disconnect(); tg.disconnect(); } catch { /* ignore */ }
      };
      this.playTone(120, 0.03, 0.85, 'triangle', 0.22);
      this.playTone(242, 0.05, 0.75, 'sine', 0.14);
    } catch {
      /* ignore */
    }
  }

  public playDialUp(): void {
    const out = studioAudioDsp.getBus();
    if (!out) return;
    const dtmf: Array<[number, number]> = [
      [697, 1209],
      [770, 1336],
      [852, 1477],
      [697, 1336],
      [770, 1209],
      [852, 1336],
    ];
    dtmf.forEach(([f1, f2], idx) => {
      this.playTone(f1, idx * 0.11, 0.08, 'sine', 0.14);
      this.playTone(f2, idx * 0.11, 0.08, 'sine', 0.14);
    });
    this.playTone(2100, 0.75, 0.45, 'sine', 0.16);
    this.playTone(1650, 1.22, 0.45, 'sawtooth', 0.11);
    this.playTone(2250, 1.35, 0.42, 'square', 0.08);
  }

  public playHddTick(): void {
    this.playTone(140, 0, 0.015, 'square', 0.06);
  }

  public playWindowSwoosh(direction: 'up' | 'down' = 'up'): void {
    if (direction === 'up') microsoftAudioEngine.playWindowOpen();
    else microsoftAudioEngine.playWindowMinimize();
  }

  public playStickyKeysChirp(): void {
    studioAudioDsp.playPcSpeakerTone(660, 0, 0.055, 0.12);
    studioAudioDsp.playPcSpeakerTone(880, 0.06, 0.055, 0.12);
    studioAudioDsp.playPcSpeakerTone(1100, 0.12, 0.08, 0.12);
  }

  public startTrack(trackId: number): void {
    this.stopTrack();
    studioAudioDsp.ensureContext();
    this.playingTrackId = trackId;
    this.stepIdx = 0;

    const track = SYNTH_TRACKS[trackId] ?? SYNTH_TRACKS[0];
    const stepMs = Math.round((60 / track.bpm / 2) * 1000);

    const patterns: Record<number, { bass: number[]; lead: number[]; type: OscillatorType }> = {
      0: {
        bass: [130.81, 130.81, 174.61, 196.0],
        lead: [523.25, 659.25, 783.99, 659.25, 698.46, 880.0, 783.99, 587.33],
        type: 'triangle',
      },
      1: {
        bass: [155.56, 116.54, 130.81, 103.83],
        lead: [622.25, 466.16, 587.33, 523.25, 466.16, 392.0, 415.3, 466.16],
        type: 'sine',
      },
      2: {
        bass: [146.83, 164.81, 174.61, 130.81],
        lead: [440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 523.25],
        type: 'sine',
      },
    };

    const pat = patterns[track.id] ?? patterns[0];
    const tick = () => {
      if (this.playingTrackId !== trackId) return;
      const s = this.stepIdx++;
      const leadFreq = pat.lead[s % pat.lead.length];
      this.playTone(leadFreq, 0, (stepMs / 1000) * 0.9, pat.type, 0.16);
      if (s % 2 === 0) {
        const bassFreq = pat.bass[Math.floor(s / 2) % pat.bass.length];
        this.playTone(bassFreq, 0, (stepMs / 1000) * 1.7, 'triangle', 0.18);
      }
      if (s % 4 === 0) {
        this.playTone(leadFreq * 1.25, 0.02, (stepMs / 1000) * 1.4, 'sine', 0.09);
      }
    };

    tick();
    this.trackTimer = window.setInterval(tick, stepMs);
  }

  public stopTrack(): void {
    if (this.trackTimer !== null) {
      window.clearInterval(this.trackTimer);
      this.trackTimer = null;
    }
    this.playingTrackId = null;
  }

  public getPlayingTrack(): number | null {
    return this.playingTrackId;
  }

  public playYahooBuzz(): void {
    studioAudioDsp.ensureContext();
    for (let i = 0; i < 6; i += 1) {
      this.playTone(i % 2 === 0 ? 185 : 230, i * 0.055, 0.048, 'sawtooth', 0.22);
    }
  }

  public playKeyClick(): void {
    studioAudioDsp.playPolyVoice({
      freq: 1150,
      pitchEnd: 340,
      duration: 0.018,
      type: 'square',
      peakGain: 0.055,
      attack: 0.002,
    });
  }

  public playAchievementChime(): void {
    studioAudioDsp.playElectricPianoVoice(587.33, 0, 0.16, 0.17, -0.2);
    studioAudioDsp.playElectricPianoVoice(739.99, 0.09, 0.18, 0.17, 0.0);
    studioAudioDsp.playElectricPianoVoice(880.0, 0.18, 0.22, 0.19, 0.15);
    studioAudioDsp.playCrystalBell(1174.66, 0.28, 0.45, 0.19, 0.0);
  }

  public playPostBeep(): void {
    studioAudioDsp.playPcSpeakerTone(800, 0, 0.12, 0.14);
  }

  public playFloppyRattle(): void {
    const offsets = [0, 0.08, 0.17, 0.24, 0.34, 0.43];
    const freqs = [150, 195, 140, 210, 165, 130];
    offsets.forEach((off, idx) => {
      this.playTone(freqs[idx], off, 0.055, 'sawtooth', 0.15);
    });
  }

  public playCdSpinHum(): void {
    studioAudioDsp.playPolyVoice({
      freq: 140,
      pitchEnd: 480,
      duration: 0.6,
      type: 'sine',
      peakGain: 0.085,
      attack: 0.2,
    });
  }

  public playCdBurnComplete(): void {
    studioAudioDsp.playElectricPianoVoice(523.25, 0, 0.16, 0.17);
    studioAudioDsp.playElectricPianoVoice(659.25, 0.1, 0.16, 0.17);
    studioAudioDsp.playElectricPianoVoice(783.99, 0.2, 0.2, 0.19);
    studioAudioDsp.playCrystalBell(1046.5, 0.32, 0.45, 0.2);
  }

  public playMissionComplete(): void {
    studioAudioDsp.playCrystalBell(659.25, 0, 0.18, 0.15);
    studioAudioDsp.playCrystalBell(987.77, 0.09, 0.32, 0.17);
  }

  public playRoverBark(): void {
    this.playTone(340, 0, 0.075, 'triangle', 0.18);
    this.playTone(580, 0.04, 0.07, 'triangle', 0.16);
    this.playTone(390, 0.14, 0.08, 'triangle', 0.18);
    this.playTone(640, 0.18, 0.08, 'triangle', 0.15);
  }

  public startFanHum(): void {
    const out = studioAudioDsp.getBus();
    if (!out || this.humOsc) return;
    try {
      const { ctx, bus } = out;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 62;
      filter.type = 'lowpass';
      filter.frequency.value = 140;
      g.gain.value = 0.025;
      osc.connect(filter);
      filter.connect(g);
      g.connect(bus);
      osc.start();
      this.humOsc = osc;
      this.humGain = g;
    } catch {
      /* ignore */
    }
  }

  public stopFanHum(): void {
    if (this.humOsc) {
      try {
        this.humOsc.stop();
        this.humOsc.disconnect();
      } catch {
        /* ignore */
      }
      this.humOsc = null;
    }
    if (this.humGain) {
      try {
        this.humGain.disconnect();
      } catch {
        /* ignore */
      }
      this.humGain = null;
    }
  }
}

function microsoftAudioDspEnsure(): void {
  studioAudioDsp.ensureContext();
}

export const soundEngine = new ProceduralSoundEngine();
