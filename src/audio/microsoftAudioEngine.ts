/**
 * Phase 5G-1: Ground-Up Studio-Grade 9-Era Windows Audio Engine
 * - Powered by `studioAudioDsp` (stereo Hall Reverb ConvolverNode + DynamicsCompressor + AnalyserNode).
 * - Unmistakable multi-voice musical synthesis across ALL 10 historical sound profiles:
 *     1.0, 3.1, 95, 98 SE, XP, Vista, 7, 8/8.1, 10, 11
 * - Covers ALL 14+ OS events: startup, shutdown, logon, logoff, click, navClick,
 *   error, criticalStop, exclamation, asterisk/ding, usbInsert, usbRemove,
 *   recycleBin, balloon, windowOpen/Minimize/Maximize, notification.
 * - Strictly honors `systemSettingsStore.soundSchemeOverride` (unless `ignoreOverride = true`
 *   is passed from SoundSchemeStudioModal for side-by-side auditioning).
 */
import type { EraId } from '../kernel/types';
import { getSystemSettings } from '../system/systemSettingsStore';
import { type StudioPolyVoiceOpts, studioAudioDsp } from './studioAudioDsp';

export type EraSoundId = EraId | '98' | 'vista-glass' | 'vista-pearl';

export type SoundEventKey =
  | 'startup'
  | 'shutdown'
  | 'logon'
  | 'logoff'
  | 'click'
  | 'navClick'
  | 'error'
  | 'criticalStop'
  | 'exclamation'
  | 'asterisk'
  | 'usbInsert'
  | 'usbRemove'
  | 'recycleBin'
  | 'balloon'
  | 'windowOpen'
  | 'windowMinimize'
  | 'windowMaximize'
  | 'notification';

class MicrosoftAudioEngine {
  public ensureContext(): AudioContext | null {
    return studioAudioDsp.ensureContext();
  }

  public getBus(): { ctx: AudioContext; bus: AudioNode } | null {
    return studioAudioDsp.getBus();
  }

  public getAnalyser(): AnalyserNode | null {
    return studioAudioDsp.getAnalyser();
  }

  public unlock(): void {
    studioAudioDsp.unlock();
  }

  public setMasterVolume(vol0to1: number, muted = false): void {
    studioAudioDsp.setMasterVolume(vol0to1, muted);
  }

  public syncFromRegistry(): void {
    studioAudioDsp.syncFromRegistry();
  }

  public playPolyVoice(opts: StudioPolyVoiceOpts): void {
    studioAudioDsp.playPolyVoice(opts);
  }

  private resolveWin9xEdition(era: EraSoundId): EraSoundId {
    if (era !== '95') return era;
    try {
      const ed = sessionStorage.getItem('wes.win9xEdition');
      return ed === '95' ? '95' : '98';
    } catch {
      return '98';
    }
  }

  public resolveActiveEra(requested?: EraSoundId, ignoreOverride = false): EraSoundId {
    if (!ignoreOverride) {
      try {
        const override = getSystemSettings().soundSchemeOverride;
        if (override && override !== 'auto') {
          return this.resolveWin9xEdition(override);
        }
      } catch {
        /* ignore */
      }
    }
    const base: EraSoundId = requested ?? 'xp';
    return ignoreOverride ? base : this.resolveWin9xEdition(base);
  }

  public playEvent(event: SoundEventKey, era?: EraSoundId, ignoreOverride = false): void {
    switch (event) {
      case 'startup': return this.playStartupChime(era ?? 'xp', ignoreOverride);
      case 'shutdown': return this.playShutdownChime(era ?? 'xp', ignoreOverride);
      case 'logon': return this.playLogon(era ?? 'xp', ignoreOverride);
      case 'logoff': return this.playLogoff(era ?? 'xp', ignoreOverride);
      case 'click': return this.playExplorerClick(era, ignoreOverride);
      case 'navClick': return this.playNavClick(era, ignoreOverride);
      case 'error': return this.playErrorStop(era ?? 'xp', ignoreOverride);
      case 'criticalStop': return this.playCriticalStop(era ?? 'xp', ignoreOverride);
      case 'exclamation': return this.playExclamation(era ?? 'xp', ignoreOverride);
      case 'asterisk': return this.playVolumeDing(era ?? 'xp', ignoreOverride);
      case 'usbInsert': return this.playUsbInsert(era, ignoreOverride);
      case 'usbRemove': return this.playUsbRemove(era, ignoreOverride);
      case 'recycleBin': return this.playRecycleCrunch(era, ignoreOverride);
      case 'balloon': return this.playBalloonPop(era, ignoreOverride);
      case 'windowOpen': return this.playWindowOpen(era, ignoreOverride);
      case 'windowMinimize': return this.playWindowMinimize(era, ignoreOverride);
      case 'windowMaximize': return this.playWindowMaximize(era, ignoreOverride);
      case 'notification': return this.playNotification(era, ignoreOverride);
    }
  }

  public playStartupChime(era: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    switch (e) {
      case '1.0':
        // Authentic 1985 PC Speaker POST + DOS prompt beep
        studioAudioDsp.playPcSpeakerTone(800, 0, 0.085, 0.16);
        studioAudioDsp.playPcSpeakerTone(1040, 0.12, 0.09, 0.15);
        studioAudioDsp.playPcSpeakerTone(1320, 0.24, 0.16, 0.14);
        break;

      case '3.1':
        // Iconic brassy TADA.WAV fanfare: C4 -> G4 -> lush C5-E5-G5-C6 swell
        studioAudioDsp.playBrassFanfareVoice(261.63, 0, 0.12, 0.15, -0.2);
        studioAudioDsp.playBrassFanfareVoice(392.0, 0.105, 0.12, 0.17, 0.2);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          studioAudioDsp.playBrassFanfareVoice(f, 0.22 + idx * 0.015, 1.05, 0.125, (idx - 1.5) * 0.35);
        });
        studioAudioDsp.playPadChord([261.63, 392.0, 523.25], 0.24, 1.15, 0.055, 3200);
        break;

      case '95':
        // Brian Eno-inspired "The Microsoft Sound": Eb-maj9 atmospheric swell + crystal bell shimmer
        studioAudioDsp.playPadChord([155.56, 233.08, 311.13, 392.0, 466.16, 587.33], 0.05, 3.1, 0.075, 2500);
        [622.25, 932.33, 1244.51, 1396.91, 830.61].forEach((f, i) => {
          studioAudioDsp.playCrystalBell(f, i * 0.11, 1.55, 0.14, (i - 2) * 0.28);
        });
        studioAudioDsp.playElectricPianoVoice(311.13, 0.42, 1.8, 0.12, -0.15);
        studioAudioDsp.playElectricPianoVoice(466.16, 0.56, 1.65, 0.11, 0.15);
        break;

      case '98': {
        // Warm orchestral glass-bell harp arpeggio into lush Cmaj9 string-pad bloom
        const harp = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
        harp.forEach((f, i) => {
          studioAudioDsp.playElectricPianoVoice(f, i * 0.072, 1.15, 0.145, (i / 7) * 0.8 - 0.4);
          if (i % 2 === 0) studioAudioDsp.playCrystalBell(f * 2, i * 0.072 + 0.02, 0.85, 0.06, 0.35 - i * 0.1);
        });
        studioAudioDsp.playPadChord([130.81, 196.0, 246.94, 329.63, 587.33], 0.28, 2.55, 0.078, 2900);
        break;
      }

      case 'xp':
        // Unmistakable bright 4-note XP electric-piano/harp startup progression: Eb5 -> Bb4 -> Ab4 -> Eb5 -> Bb4
        studioAudioDsp.playElectricPianoVoice(622.25, 0.0, 0.65, 0.25, -0.2);
        studioAudioDsp.playElectricPianoVoice(466.16, 0.2, 0.52, 0.22, 0.15);
        studioAudioDsp.playElectricPianoVoice(415.3, 0.42, 0.72, 0.22, -0.15);
        studioAudioDsp.playElectricPianoVoice(622.25, 0.7, 0.82, 0.26, 0.2);
        studioAudioDsp.playElectricPianoVoice(466.16, 0.96, 1.6, 0.24, 0.0);
        studioAudioDsp.playCrystalBell(1244.51, 0.72, 1.35, 0.09, 0.35);
        studioAudioDsp.playCrystalBell(932.33, 0.98, 1.5, 0.11, -0.3);
        studioAudioDsp.playPadChord([155.56, 233.08, 311.13, 392.0], 0.38, 2.45, 0.075, 2800);
        break;

      case 'vista':
        // Signature 4-note crystalline glass marimba/bell startup over deep Abmaj9 pad
        studioAudioDsp.playCrystalBell(415.3, 0.0, 0.9, 0.2, -0.25);
        studioAudioDsp.playMarimbaVoice(415.3, 0.0, 0.45, 0.14, -0.25);
        studioAudioDsp.playCrystalBell(622.25, 0.19, 0.92, 0.21, 0.2);
        studioAudioDsp.playMarimbaVoice(622.25, 0.19, 0.48, 0.13, 0.2);
        studioAudioDsp.playCrystalBell(466.16, 0.4, 0.95, 0.2, -0.15);
        studioAudioDsp.playCrystalBell(622.25, 0.66, 1.75, 0.22, 0.1);
        studioAudioDsp.playPadChord([207.65, 311.13, 392.0, 466.16], 0.22, 2.5, 0.074, 3000);
        break;

      case 'vista-glass':
        // 2008 Vista Ultimate Extra: luminous blown glass-harp & crystalline bell shimmer
        [523.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
          studioAudioDsp.playCrystalBell(f, i * 0.11, 1.65, 0.165, (i - 2) * 0.28);
          studioAudioDsp.playCrystalBell(f * 2, i * 0.11 + 0.03, 1.1, 0.055, -(i - 2) * 0.28);
        });
        studioAudioDsp.playPadChord([261.63, 392.0, 493.88, 783.99], 0.2, 2.45, 0.06, 4200);
        break;

      case 'vista-pearl':
        // 2008 Vista Ultimate Extra: warm luminous ceramic-pearl marimba & mellow Rhodes chord
        [349.23, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          studioAudioDsp.playMarimbaVoice(f, i * 0.095, 1.15, 0.175, (i - 2) * 0.2);
          studioAudioDsp.playElectricPianoVoice(f, i * 0.095 + 0.02, 1.35, 0.12, -(i - 2) * 0.16);
        });
        studioAudioDsp.playPadChord([174.61, 261.63, 392.0, 523.25], 0.24, 2.2, 0.058, 2200);
        break;

      case '7':
        // Refined ethereal sparkling glass-bell & airy pad lift (brighter than Vista!)
        studioAudioDsp.playCrystalBell(415.3, 0.0, 0.85, 0.19, -0.28);
        studioAudioDsp.playCrystalBell(622.25, 0.16, 0.88, 0.21, 0.22);
        studioAudioDsp.playCrystalBell(466.16, 0.34, 0.92, 0.2, -0.18);
        studioAudioDsp.playCrystalBell(622.25, 0.56, 1.7, 0.23, 0.08);
        studioAudioDsp.playCrystalBell(932.33, 0.6, 1.5, 0.13, 0.42);
        studioAudioDsp.playCrystalBell(1244.51, 0.66, 1.4, 0.085, -0.42);
        studioAudioDsp.playPadChord([207.65, 311.13, 466.16, 523.25], 0.18, 2.35, 0.07, 3400);
        break;

      case '8':
        // Clean percussive Metro wooden marimba & kalimba chime
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          studioAudioDsp.playMarimbaVoice(f, i * 0.075, 0.72, 0.2, (i - 1.5) * 0.26);
        });
        studioAudioDsp.playPadChord([261.63, 392.0], 0.15, 1.25, 0.036, 2200);
        break;

      case '10':
        // Bright Fluent kalimba/bell chord bloom
        [523.25, 659.25, 783.99, 987.77, 1318.51].forEach((f, i) => {
          studioAudioDsp.playMarimbaVoice(f, i * 0.068, 0.75, 0.18, (i - 2) * 0.22);
          studioAudioDsp.playCrystalBell(f, i * 0.068 + 0.02, 0.9, 0.09, -(i - 2) * 0.22);
        });
        studioAudioDsp.playPadChord([261.63, 329.63, 493.88], 0.18, 1.55, 0.048, 2700);
        break;

      case '11':
      default:
        // Warm, round, calm Rhodes + soft marimba Fmaj9 bloom (F4-A4-C5-E5-G5)
        [349.23, 440.0, 523.25, 659.25, 783.99].forEach((f, i) => {
          studioAudioDsp.playElectricPianoVoice(f, i * 0.095, 1.55, 0.195, (i - 2) * 0.22);
          studioAudioDsp.playMarimbaVoice(f, i * 0.095, 0.52, 0.075, -(i - 2) * 0.18);
        });
        studioAudioDsp.playPadChord([174.61, 261.63, 329.63, 440.0], 0.18, 2.2, 0.056, 2100);
        break;
    }
  }

  public playShutdownChime(era: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    switch (e) {
      case '1.0':
        studioAudioDsp.playPcSpeakerTone(880, 0, 0.09, 0.15);
        studioAudioDsp.playPcSpeakerTone(440, 0.11, 0.2, 0.14);
        break;
      case '3.1':
        // CHIMES.WAV descending bell motif
        [1046.5, 987.77, 783.99, 659.25, 523.25].forEach((f, i) => {
          studioAudioDsp.playCrystalBell(f, i * 0.095, 0.78, 0.16, 0.35 - i * 0.16);
        });
        break;
      case '95':
        studioAudioDsp.playPadChord([207.65, 311.13, 392.0], 0.0, 0.65, 0.082, 2200);
        studioAudioDsp.playPadChord([174.61, 261.63, 349.23], 0.44, 0.65, 0.078, 2000);
        studioAudioDsp.playPadChord([155.56, 233.08, 311.13, 392.0], 0.88, 1.45, 0.084, 1850);
        break;
      case '98':
        studioAudioDsp.playElectricPianoVoice(349.23, 0.0, 0.5, 0.21, -0.2);
        studioAudioDsp.playElectricPianoVoice(311.13, 0.26, 0.5, 0.2, 0.15);
        studioAudioDsp.playElectricPianoVoice(261.63, 0.52, 0.55, 0.195, -0.15);
        studioAudioDsp.playElectricPianoVoice(233.08, 0.78, 1.4, 0.22, 0.0);
        studioAudioDsp.playPadChord([116.54, 155.56, 233.08], 0.5, 1.75, 0.072, 2200);
        break;
      case 'xp':
        // Iconic 4-note descending XP Shutdown melody: Ab5 -> Eb5 -> Bb4 -> Ab4
        studioAudioDsp.playElectricPianoVoice(830.61, 0.0, 0.48, 0.23, 0.22);
        studioAudioDsp.playElectricPianoVoice(622.25, 0.23, 0.48, 0.22, -0.18);
        studioAudioDsp.playElectricPianoVoice(466.16, 0.46, 0.55, 0.21, 0.14);
        studioAudioDsp.playElectricPianoVoice(415.3, 0.72, 1.35, 0.24, 0.0);
        studioAudioDsp.playPadChord([207.65, 311.13], 0.42, 1.55, 0.068, 2200);
        break;
      case 'vista-glass':
        [1318.51, 1046.5, 783.99, 523.25].forEach((f, i) => {
          studioAudioDsp.playCrystalBell(f, i * 0.14, 1.15, 0.16, (1.5 - i) * 0.26);
        });
        studioAudioDsp.playPadChord([261.63, 392.0], 0.28, 1.6, 0.042, 3800);
        break;
      case 'vista-pearl':
        [783.99, 659.25, 523.25, 349.23].forEach((f, i) => {
          studioAudioDsp.playMarimbaVoice(f, i * 0.13, 0.85, 0.17, (1.5 - i) * 0.2);
          studioAudioDsp.playElectricPianoVoice(f, i * 0.13, 0.95, 0.1, 0);
        });
        break;
      case 'vista':
      case '7':
        [622.25, 523.25, 466.16, 415.3].forEach((f, i) => {
          studioAudioDsp.playCrystalBell(f, i * 0.155, 0.9, 0.175, (1.5 - i) * 0.22);
        });
        studioAudioDsp.playPadChord([207.65, 311.13], 0.25, 1.4, 0.045, 2200);
        break;
      case '8':
      case '10':
        [987.77, 783.99, 659.25, 523.25].forEach((f, i) => {
          studioAudioDsp.playMarimbaVoice(f, i * 0.08, 0.65, 0.17, (1.5 - i) * 0.2);
        });
        break;
      case '11':
      default:
        [783.99, 659.25, 523.25, 440.0, 349.23].forEach((f, i) => {
          studioAudioDsp.playElectricPianoVoice(f, i * 0.092, 0.85, 0.175, (2 - i) * 0.18);
        });
        studioAudioDsp.playPadChord([174.61, 261.63], 0.35, 1.25, 0.04, 1800);
        break;
    }
  }

  public playLogon(era: EraSoundId = 'xp', ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === '1.0') {
      studioAudioDsp.playPcSpeakerTone(660, 0, 0.08, 0.14);
      studioAudioDsp.playPcSpeakerTone(990, 0.09, 0.11, 0.14);
      return;
    }
    if (e === 'vista-glass') {
      [783.99, 1046.5, 1318.51].forEach((f, i) => {
        studioAudioDsp.playCrystalBell(f, i * 0.085, 0.92, 0.16, (i - 1) * 0.24);
      });
      return;
    }
    if (e === 'vista-pearl') {
      [523.25, 659.25, 880.0].forEach((f, i) => {
        studioAudioDsp.playMarimbaVoice(f, i * 0.08, 0.72, 0.17, (i - 1) * 0.2);
      });
      return;
    }
    if (e === '7' || e === 'vista') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        studioAudioDsp.playCrystalBell(f, i * 0.09, 0.72, 0.15, (i - 1.5) * 0.2);
      });
      return;
    }
    if (e === '11') {
      [440.0, 523.25, 659.25].forEach((f, i) => {
        studioAudioDsp.playElectricPianoVoice(f, i * 0.08, 0.75, 0.17, (i - 1) * 0.22);
      });
      return;
    }
    studioAudioDsp.playElectricPianoVoice(523.25, 0, 0.45, 0.19, -0.15);
    studioAudioDsp.playElectricPianoVoice(659.25, 0.12, 0.55, 0.2, 0.15);
    studioAudioDsp.playCrystalBell(1046.5, 0.22, 0.85, 0.12, 0.0);
  }

  public playLogoff(era: EraSoundId = 'xp', ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === '1.0') {
      studioAudioDsp.playPcSpeakerTone(660, 0, 0.08, 0.13);
      studioAudioDsp.playPcSpeakerTone(330, 0.09, 0.14, 0.13);
      return;
    }
    if (e === 'vista' || e === '7') {
      [783.99, 659.25, 523.25].forEach((f, i) => {
        studioAudioDsp.playCrystalBell(f, i * 0.11, 0.7, 0.145, (1 - i) * 0.22);
      });
      return;
    }
    studioAudioDsp.playElectricPianoVoice(659.25, 0, 0.38, 0.17, 0.15);
    studioAudioDsp.playElectricPianoVoice(523.25, 0.14, 0.48, 0.17, -0.15);
    studioAudioDsp.playElectricPianoVoice(392.0, 0.28, 0.8, 0.18, 0.0);
  }

  public playVolumeDing(era: EraSoundId = 'xp', ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === '1.0') {
      studioAudioDsp.playPcSpeakerTone(880, 0, 0.11, 0.15);
    } else if (e === '3.1') {
      studioAudioDsp.playCrystalBell(880, 0, 0.34, 0.18);
    } else if (e === 'vista-glass') {
      studioAudioDsp.playCrystalBell(1174.66, 0, 0.36, 0.16);
      studioAudioDsp.playCrystalBell(1567.98, 0.05, 0.48, 0.13);
    } else if (e === 'vista-pearl') {
      studioAudioDsp.playMarimbaVoice(783.99, 0, 0.34, 0.17);
      studioAudioDsp.playElectricPianoVoice(1046.5, 0.05, 0.4, 0.12);
    } else if (e === 'vista' || e === '7') {
      studioAudioDsp.playCrystalBell(987.77, 0, 0.5, 0.2);
      studioAudioDsp.playCrystalBell(1479.98, 0.025, 0.38, 0.1);
    } else if (e === '8' || e === '10') {
      studioAudioDsp.playMarimbaVoice(880, 0, 0.4, 0.19);
      studioAudioDsp.playMarimbaVoice(1318.51, 0.035, 0.32, 0.12);
    } else if (e === '11') {
      studioAudioDsp.playElectricPianoVoice(698.46, 0, 0.45, 0.18);
      studioAudioDsp.playElectricPianoVoice(1046.5, 0.04, 0.4, 0.11);
    } else {
      studioAudioDsp.playCrystalBell(880, 0, 0.42, 0.21);
    }
  }

  public playExclamation(era: EraSoundId = 'xp', ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === '1.0') {
      studioAudioDsp.playPcSpeakerTone(740, 0, 0.09, 0.15);
      studioAudioDsp.playPcSpeakerTone(1040, 0.1, 0.12, 0.15);
      return;
    }
    if (e === 'vista' || e === '7') {
      studioAudioDsp.playCrystalBell(659.25, 0, 0.35, 0.18);
      studioAudioDsp.playCrystalBell(987.77, 0.06, 0.55, 0.16);
      return;
    }
    if (e === '8' || e === '10' || e === '11') {
      studioAudioDsp.playMarimbaVoice(587.33, 0, 0.28, 0.18);
      studioAudioDsp.playElectricPianoVoice(880, 0.065, 0.42, 0.16);
      return;
    }
    studioAudioDsp.playElectricPianoVoice(523.25, 0, 0.24, 0.19);
    studioAudioDsp.playCrystalBell(1046.5, 0.06, 0.45, 0.18);
  }

  public playCriticalStop(era: EraSoundId = 'xp', ignoreOverride = false): void {
    this.playErrorStop(era, ignoreOverride);
  }

  public playErrorStop(era: EraSoundId = 'xp', ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === '1.0') {
      studioAudioDsp.playPcSpeakerTone(190, 0, 0.24, 0.18);
      return;
    }
    if (e === '3.1') {
      // CHORD.WAV rich brassy dissonant chord
      [196.0, 233.08, 293.66, 369.99].forEach((f, i) => {
        studioAudioDsp.playBrassFanfareVoice(f, 0, 0.42, 0.095, (i - 1.5) * 0.25);
      });
      return;
    }
    if (e === 'vista-glass') {
      studioAudioDsp.playCrystalBell(659.25, 0, 0.34, 0.15);
      studioAudioDsp.playCrystalBell(493.88, 0.07, 0.44, 0.14);
      return;
    }
    if (e === 'vista-pearl') {
      studioAudioDsp.playMarimbaVoice(440, 0, 0.26, 0.16);
      studioAudioDsp.playMarimbaVoice(329.63, 0.07, 0.34, 0.16);
      return;
    }
    if (e === 'vista' || e === '7') {
      studioAudioDsp.playPolyVoice({ freq: 246.94, startOffset: 0, duration: 0.3, type: 'triangle', peakGain: 0.22, lpCutoff: 1900 });
      studioAudioDsp.playPolyVoice({ freq: 185.0, startOffset: 0.055, duration: 0.38, type: 'sine', peakGain: 0.24 });
      return;
    }
    if (e === '8' || e === '10') {
      studioAudioDsp.playMarimbaVoice(311.13, 0, 0.22, 0.2);
      studioAudioDsp.playMarimbaVoice(233.08, 0.075, 0.32, 0.2);
      return;
    }
    if (e === '11') {
      studioAudioDsp.playElectricPianoVoice(293.66, 0, 0.26, 0.19);
      studioAudioDsp.playElectricPianoVoice(220.0, 0.085, 0.36, 0.19);
      return;
    }
    // Iconic heavy Windows 95 / 98 / XP Critical Stop Chord
    studioAudioDsp.playPolyVoice({ freq: 185, startOffset: 0, duration: 0.32, type: 'sawtooth', peakGain: 0.17, lpCutoff: 1500 });
    studioAudioDsp.playPolyVoice({ freq: 138.59, startOffset: 0.05, duration: 0.4, type: 'sawtooth', peakGain: 0.19, lpCutoff: 1250 });
    studioAudioDsp.playPolyVoice({ freq: 277.18, startOffset: 0.02, duration: 0.3, type: 'triangle', peakGain: 0.12, lpCutoff: 1800 });
  }

  public playUsbInsert(era?: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === '1.0') {
      studioAudioDsp.playPcSpeakerTone(523, 0, 0.06, 0.12);
      studioAudioDsp.playPcSpeakerTone(784, 0.07, 0.09, 0.12);
      return;
    }
    if (e === 'vista' || e === '7') {
      studioAudioDsp.playCrystalBell(523.25, 0, 0.2, 0.16, -0.2);
      studioAudioDsp.playCrystalBell(659.25, 0.085, 0.22, 0.16, 0.0);
      studioAudioDsp.playCrystalBell(783.99, 0.17, 0.42, 0.19, 0.2);
      return;
    }
    if (e === '8' || e === '10') {
      studioAudioDsp.playMarimbaVoice(523.25, 0, 0.16, 0.19, -0.2);
      studioAudioDsp.playMarimbaVoice(783.99, 0.085, 0.28, 0.21, 0.2);
      return;
    }
    if (e === '11') {
      studioAudioDsp.playElectricPianoVoice(523.25, 0, 0.18, 0.17, -0.2);
      studioAudioDsp.playElectricPianoVoice(659.25, 0.09, 0.18, 0.17, 0.0);
      studioAudioDsp.playElectricPianoVoice(987.77, 0.18, 0.36, 0.19, 0.2);
      return;
    }
    // Iconic XP/98 3-note rising Hardware Insert
    studioAudioDsp.playElectricPianoVoice(523.25, 0, 0.18, 0.2, -0.2);
    studioAudioDsp.playElectricPianoVoice(659.25, 0.085, 0.18, 0.21, 0.0);
    studioAudioDsp.playElectricPianoVoice(783.99, 0.17, 0.36, 0.23, 0.2);
  }

  public playUsbRemove(era?: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === '1.0') {
      studioAudioDsp.playPcSpeakerTone(784, 0, 0.06, 0.12);
      studioAudioDsp.playPcSpeakerTone(440, 0.07, 0.09, 0.12);
      return;
    }
    if (e === 'vista' || e === '7') {
      studioAudioDsp.playCrystalBell(783.99, 0, 0.2, 0.16, 0.2);
      studioAudioDsp.playCrystalBell(587.33, 0.085, 0.22, 0.16, 0.0);
      studioAudioDsp.playCrystalBell(523.25, 0.17, 0.4, 0.19, -0.2);
      return;
    }
    if (e === '8' || e === '10') {
      studioAudioDsp.playMarimbaVoice(783.99, 0, 0.16, 0.18, 0.2);
      studioAudioDsp.playMarimbaVoice(523.25, 0.085, 0.26, 0.2, -0.2);
      return;
    }
    if (e === '11') {
      studioAudioDsp.playElectricPianoVoice(783.99, 0, 0.18, 0.16, 0.2);
      studioAudioDsp.playElectricPianoVoice(587.33, 0.09, 0.18, 0.16, 0.0);
      studioAudioDsp.playElectricPianoVoice(440.0, 0.18, 0.36, 0.18, -0.2);
      return;
    }
    // Iconic XP/98 3-note falling Hardware Remove
    studioAudioDsp.playElectricPianoVoice(783.99, 0, 0.18, 0.2, 0.2);
    studioAudioDsp.playElectricPianoVoice(587.33, 0.085, 0.18, 0.2, 0.0);
    studioAudioDsp.playElectricPianoVoice(523.25, 0.17, 0.34, 0.22, -0.2);
  }

  public playExplorerClick(era?: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === 'vista-glass') {
      studioAudioDsp.playCrystalBell(1480, 0, 0.06, 0.055);
      return;
    }
    if (e === 'vista-pearl') {
      studioAudioDsp.playMarimbaVoice(720, 0, 0.055, 0.06);
      return;
    }
    studioAudioDsp.playSoftClick(e);
  }

  public playNavClick(era?: EraSoundId, ignoreOverride = false): void {
    this.playExplorerClick(era, ignoreOverride);
  }

  public playBalloonPop(era?: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === '1.0') {
      studioAudioDsp.playPcSpeakerTone(1200, 0, 0.05, 0.1);
      return;
    }
    studioAudioDsp.playPolyVoice({
      freq: e === '11' ? 520 : 420,
      pitchEnd: e === '11' ? 920 : 1080,
      duration: 0.085,
      type: 'sine',
      peakGain: e === '11' ? 0.14 : 0.19,
      attack: 0.012,
    });
  }

  public playNotification(era?: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    if (e === '10') {
      // Bright Fluent tri-tone notification chime
      studioAudioDsp.playMarimbaVoice(587.33, 0, 0.22, 0.18, -0.2);
      studioAudioDsp.playMarimbaVoice(880.0, 0.085, 0.26, 0.19, 0.0);
      studioAudioDsp.playCrystalBell(1174.66, 0.17, 0.55, 0.15, 0.2);
      return;
    }
    if (e === '11') {
      // Soft rounded Win 11 notification pluck
      studioAudioDsp.playElectricPianoVoice(523.25, 0, 0.26, 0.16, -0.18);
      studioAudioDsp.playElectricPianoVoice(783.99, 0.095, 0.42, 0.18, 0.18);
      return;
    }
    if (e === '8') {
      studioAudioDsp.playMarimbaVoice(659.25, 0, 0.18, 0.18, -0.2);
      studioAudioDsp.playMarimbaVoice(987.77, 0.075, 0.34, 0.2, 0.2);
      return;
    }
    this.playBalloonPop(e, true);
  }

  public playWindowOpen(era?: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    studioAudioDsp.playPolyVoice({
      freq: e === '1.0' ? 420 : 280,
      pitchEnd: e === '1.0' ? 680 : 520,
      duration: 0.085,
      type: e === '1.0' ? 'square' : 'sine',
      peakGain: e === '1.0' ? 0.04 : 0.06,
      attack: 0.014,
    });
  }

  public playWindowMinimize(era?: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    studioAudioDsp.playPolyVoice({
      freq: e === '1.0' ? 540 : 480,
      pitchEnd: e === '1.0' ? 280 : 220,
      duration: 0.09,
      type: e === '1.0' ? 'square' : 'sine',
      peakGain: e === '1.0' ? 0.035 : 0.06,
      attack: 0.014,
    });
  }

  public playWindowMaximize(era?: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    studioAudioDsp.playPolyVoice({
      freq: e === '1.0' ? 360 : 320,
      pitchEnd: e === '1.0' ? 760 : 620,
      duration: 0.085,
      type: e === '1.0' ? 'square' : 'sine',
      peakGain: e === '1.0' ? 0.035 : 0.055,
      attack: 0.012,
    });
  }

  public playRecycleCrunch(era?: EraSoundId, ignoreOverride = false): void {
    const e = this.resolveActiveEra(era, ignoreOverride);
    studioAudioDsp.playPaperCrumple(e === 'vista-glass' || e === 'vista-pearl' ? 'vista' : e);
  }
}

export const microsoftAudioEngine = new MicrosoftAudioEngine();
