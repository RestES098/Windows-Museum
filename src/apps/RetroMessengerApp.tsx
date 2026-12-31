/**
 * Phase 5G-2D: Ground-Up 5-Generation Instant Messenger (`RetroMessengerApp.tsx`)
 * - 1. `Win 95 / 98 SE` — `ICQ 98b`: #C0C0C0 3D-beveled buddy list, 8-petal flower SVG, UIN #104892,
 *      synthesized mute-safe `"Uh-oh!"` chime, Online/Away/N/A/Invisible.
 * - 2. `Win XP` — `Yahoo! Messenger 7.0`: Metallic purple/silver/gold chrome, `BUZZ!!!` shake & buzzer,
 *      6 animated inline-SVG `Audibles` w/ synth jingles, interactive live shared `Doodle` canvas
 *      (user draws -> buddy draws back -> save `.PNG` to `C:\Pictures`), VFS file transfer!
 * - 3. `Win Vista / 7` — `Windows Live Messenger 2009 (MSN)`: Glossy emerald-turquoise Aero glass,
 *      live `"What I'm Listening To"` synced to `useMediaSession()`, `Nudge` shake, 3 full-chat animated SVG `Winks`.
 * - 4. `Win 8 / 10` — `Skype`: #00AFF0 sky-blue UI, bubbling ringtone, simulated Voice/Video Call View
 *      with animated avatar canvas, live call timer, reactive waveform, Mute/Cam/Share/End Call.
 * - 5. `Win 11` — `Microsoft Teams (Fluent 2 Mica)`: Light/Dark Mica indigo rail, channels,
 *      threaded replies, SVG reaction pills, `Meet Now` preview, and `(Windows)` dinosaur tribute card.
 * - Strictly preserves `RetroMessengerSurface` & `RetroMessengerCompactSurface` for Mobile Companion.
 * - Zero Unicode emojis — bespoke inline SVGs & Canvas artwork only!
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useUserProfile } from '../data/eraAvatars';
import { SIM_REG_PATH, getValue as getKernelValue, useRegistry, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { VFS_IDS } from '../kernel/vfs';
import { emitOsNotification } from '../system/EraNotificationToast';
import { useMediaSession } from '../system/mediaDspEngine';
import { completeQuest } from '../system/questsStore';
import { getLiveAudioMix } from '../system/systemSettingsStore';
import { createFile as vfsCreateFile } from '../system/vfsStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';
import { VfsFileDialog } from './explorer/VfsFileDialog';

export type MessengerSkin = 'icq' | 'yahoo' | 'msn' | 'skype' | 'teams';

export const MESSENGER_OPEN_EVENT = 'wes:open-messenger';

export function openRetroMessenger(overrideSkin?: MessengerSkin): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ skin?: MessengerSkin }>(MESSENGER_OPEN_EVENT, {
      detail: overrideSkin ? { skin: overrideSkin } : {},
    }),
  );
}

function skinForEra(era: EraId): MessengerSkin {
  if (era === '1.0' || era === '3.1' || era === '95') return 'icq';
  if (era === 'xp') return 'yahoo';
  if (era === 'vista' || era === '7') return 'msn';
  if (era === '8' || era === '10') return 'skype';
  return 'teams';
}

// =========================================================================
// Mute-Safe Era Messenger Web Audio Synthesizer
// =========================================================================
let msgAudioCtx: AudioContext | null = null;

function getMsgGain(): number {
  try {
    const mutedVal = getKernelValue(useRegistry.getState().tree, SIM_REG_PATH, 'Muted')?.data;
    if (Number(mutedVal) === 1) return 0;
    const mix = getLiveAudioMix();
    if (!mix.systemSoundsEnabled) return 0;
    return Math.max(0, Math.min(1, mix.master * mix.system));
  } catch {
    return 0.4;
  }
}

function playMsgNote(
  freqA: number,
  freqB: number,
  dur: number,
  type: OscillatorType,
  gainPeak: number,
  offset = 0,
): void {
  const vol = getMsgGain();
  if (vol <= 0.01 || typeof window === 'undefined') return;
  try {
    if (!msgAudioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      msgAudioCtx = new Ctor();
    }
    if (msgAudioCtx.state === 'suspended') {
      void msgAudioCtx.resume().catch(() => {});
    }
    const now = msgAudioCtx.currentTime + offset;
    const osc = msgAudioCtx.createOscillator();
    const gain = msgAudioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, now);
    if (freqB !== freqA) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqB), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(msgAudioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    /* ignore audio errors */
  }
}

function playIcqUhOh(): void {
  playMsgNote(520, 620, 0.14, 'triangle', 0.12, 0);
  playMsgNote(780, 560, 0.18, 'triangle', 0.13, 0.16);
}

function playYahooBuzz(): void {
  for (let i = 0; i < 6; i++) {
    playMsgNote(160 + (i % 2) * 35, 130, 0.06, 'sawtooth', 0.13, i * 0.07);
  }
}

function playMsnNudge(): void {
  playMsgNote(660, 990, 0.08, 'sine', 0.11, 0);
  playMsgNote(880, 440, 0.1, 'triangle', 0.12, 0.08);
  playMsgNote(740, 1120, 0.12, 'sine', 0.11, 0.17);
}

function playSkypeRing(): void {
  playMsgNote(392, 523, 0.16, 'sine', 0.1, 0);
  playMsgNote(523, 659, 0.16, 'sine', 0.1, 0.18);
  playMsgNote(659, 784, 0.24, 'sine', 0.1, 0.36);
}

// =========================================================================
// Inline SVG Brand Icons, Audibles & Winks (Zero Emojis)
// =========================================================================
const IcqFlowerSvg: React.FC<{ online?: boolean; size?: number }> = ({ online = true, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
      <ellipse
        key={deg}
        cx="12"
        cy="6"
        rx="2.6"
        ry="4.5"
        fill={online ? (deg === 45 ? '#DC2626' : '#22C55E') : '#9CA3AF'}
        stroke="#1F2937"
        strokeWidth="0.6"
        transform={`rotate(${deg} 12 12)`}
      />
    ))}
    <circle cx="12" cy="12" r="2.6" fill="#FACC15" stroke="#78350F" strokeWidth="0.7" />
  </svg>
);

const MsnTwinSvg: React.FC<{ status?: 'online' | 'busy' | 'away'; size?: number }> = ({ status = 'online', size = 20 }) => {
  const col = status === 'busy' ? '#EF4444' : status === 'away' ? '#F59E0B' : '#22C55E';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <circle cx="9" cy="8" r="3.4" fill={col} stroke="#FFFFFF" strokeWidth="1" />
      <path d="M3.5 18c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2" fill={col} stroke="#FFFFFF" strokeWidth="1" />
      <circle cx="16.5" cy="9.5" r="2.8" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1" />
      <path d="M12.5 18.5c.3-2.5 2-4.2 4.2-4.2 2.2 0 4 1.8 4.2 4.2" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1" />
    </svg>
  );
};

interface AudibleDef {
  id: string;
  labelEn: string;
  labelFa: string;
  color: string;
  jingle: () => void;
  svg: React.ReactNode;
}

const AUDIBLES: AudibleDef[] = [
  {
    id: 'applause',
    labelEn: 'Applause',
    labelFa: 'تشویق',
    color: '#D97706',
    jingle: () => {
      for (let i = 0; i < 4; i++) playMsgNote(500 + i * 90, 900, 0.06, 'triangle', 0.08, i * 0.07);
    },
    svg: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M6 13l4-4 3 3-4 4-3-3zM12 7l3-3 3 3-3 3M5 5l2 2M19 5l-2 2M12 2v2" />
      </svg>
    ),
  },
  {
    id: 'guitar',
    labelEn: 'Guitar Riff',
    labelFa: 'گیتار راک',
    color: '#7C3AED',
    jingle: () => {
      playMsgNote(220, 220, 0.14, 'sawtooth', 0.09, 0);
      playMsgNote(277, 277, 0.14, 'sawtooth', 0.09, 0.12);
      playMsgNote(330, 440, 0.22, 'sawtooth', 0.1, 0.24);
    },
    svg: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="9" cy="15" r="4.5" />
        <path d="M12.5 11.5L20 4M18 4h2v2" />
      </svg>
    ),
  },
  {
    id: 'laugh',
    labelEn: 'Laugh Star',
    labelFa: 'خنده ستاره',
    color: '#059669',
    jingle: () => {
      [587, 740, 587, 880].forEach((f, i) => playMsgNote(f, f + 40, 0.07, 'sine', 0.09, i * 0.08));
    },
    svg: (
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <polygon points="12,2 15,8.5 22,9.2 17,14 18.5,21 12,17.5 5.5,21 7,14 2,9.2 9,8.5" fill="#FACC15" stroke="#854D0E" strokeWidth="1.3" />
      </svg>
    ),
  },
  {
    id: 'modem',
    labelEn: '56K Dial-Up',
    labelFa: 'صدای مودم',
    color: '#0284C7',
    jingle: () => {
      playMsgNote(1200, 1800, 0.12, 'square', 0.06, 0);
      playMsgNote(1400, 900, 0.14, 'square', 0.06, 0.13);
      playMsgNote(2100, 2100, 0.15, 'sine', 0.06, 0.28);
    },
    svg: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="8" width="18" height="9" rx="2" />
        <circle cx="7" cy="12.5" r="1.2" fill="currentColor" />
        <circle cx="11" cy="12.5" r="1.2" fill="currentColor" />
        <path d="M16 12.5h3" />
      </svg>
    ),
  },
  {
    id: 'heart',
    labelEn: 'Heart Pop',
    labelFa: 'قلب پرنده',
    color: '#E11D48',
    jingle: () => {
      playMsgNote(523, 659, 0.12, 'sine', 0.09, 0);
      playMsgNote(659, 784, 0.18, 'sine', 0.09, 0.11);
    },
    svg: (
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" fill="#F43F5E" stroke="#881337" strokeWidth="1.2" />
      </svg>
    ),
  },
  {
    id: 'coffee',
    labelEn: 'Coffee Break',
    labelFa: 'استراحت قهوه',
    color: '#92400E',
    jingle: () => {
      playMsgNote(440, 554, 0.1, 'triangle', 0.08, 0);
      playMsgNote(659, 659, 0.16, 'triangle', 0.08, 0.1);
    },
    svg: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="4" y="8" width="12" height="10" rx="2" />
        <path d="M16 10h2a2 2 0 0 1 0 4h-2M8 5v1M12 4v2" />
      </svg>
    ),
  },
];

type BuddyId = 'alex' | 'sara' | 'dev' | 'rover';

interface BuddyDef {
  id: BuddyId;
  handle: string;
  uin: string;
  color: string;
  greetingEn: string;
  greetingFa: string;
  giftFile?: { fileName: string; content: string };
}

const BUDDIES: BuddyDef[] = [
  {
    id: 'alex',
    handle: 'Alex_98SE',
    uin: '104892',
    color: '#2563EB',
    greetingEn: 'Hey! Just synced my 56K modem. Try sending a BUZZ or Doodle!',
    greetingFa: 'سلام! همین الان با مودم ۵۶K وصل شدم. یه BUZZ یا نقاشی مشترک امتحان کن!',
    giftFile: {
      fileName: 'Tips_Win98SE.txt',
      content: 'Windows 98 SE Tips\r\n1. Press F in SkiFree to outrun the Yeti.\r\n2. Try renaming a folder to: and now, the moment you\'ve all been waiting for\r\n',
    },
  },
  {
    id: 'sara',
    handle: 'Sara_XP_Curator',
    uin: '209144',
    color: '#7C3AED',
    greetingEn: 'Welcome back to Windows Museum · Collector\'s Edition! Want to check the live Audibles?',
    greetingFa: 'به موزه ویندوز · نسخه کلکسیونی خوش برگشتی! استیکرهای صوتی Audibles رو امتحان کردی؟',
    giftFile: {
      fileName: 'Museum_Secret_Map.txt',
      content: 'Windows Museum · Collector\'s Edition Secret Map\r\n- Run: dxdiag (Test Direct3D 3D Cube!)\r\n- Run: mahjong / spider / freecell / osk\r\n',
    },
  },
  {
    id: 'dev',
    handle: 'Dev_2005',
    uin: '318775',
    color: '#059669',
    greetingEn: 'Type (Windows) in Teams or try Alt+Enter on any Explorer file!',
    greetingFa: 'توی Teams عبارت (Windows) رو تایپ کن یا توی Explorer دکمه Alt+Enter بزن!',
  },
  {
    id: 'rover',
    handle: 'Rover_Guide',
    uin: '402001',
    color: '#D97706',
    greetingEn: 'Woof! Ready for file transfers or a game of InkBall / Mahjong?',
    greetingFa: 'واق واق! آماده انتقال فایل یا یه دست بازی InkBall و Mahjong هستم!',
  },
];

interface MsgItem {
  id: string;
  sender: 'me' | 'buddy';
  text: string;
  isAlert?: boolean;
  audibleId?: string;
  ts: number;
  channel?: string;
  reactions?: number;
  isDinoTribute?: boolean;
  giftFile?: { fileName: string; content: string; accepted?: boolean };
  sentFileName?: string;
}

const SHAKE_CSS = `
@keyframes msg-shake {
  0%, 100% { transform: translate(0, 0); }
  15% { transform: translate(-7px, 4px); }
  30% { transform: translate(7px, -5px); }
  45% { transform: translate(-6px, -3px); }
  60% { transform: translate(6px, 5px); }
  75% { transform: translate(-4px, 2px); }
}
.msg-shaking { animation: msg-shake 0.48s ease-in-out; }
@keyframes wink-pop {
  0% { transform: scale(0.4) rotate(-8deg); opacity: 0; }
  40% { transform: scale(1.08) rotate(3deg); opacity: 1; }
  80% { transform: scale(1) rotate(0deg); opacity: 1; }
  100% { transform: scale(0.95); opacity: 0; }
}
.wink-anim { animation: wink-pop 2.1s ease-out forwards; }
`;

export const RetroMessengerSurface: React.FC<{ compact?: boolean; overrideSkin?: MessengerSkin }> = ({
  compact = false,
  overrideSkin,
}) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const profile = useUserProfile();
  const media = useMediaSession();

  const skin: MessengerSkin = overrideSkin ?? skinForEra(era);
  const myName = profile.displayName?.trim() || 'Time Traveler';

  const [activeBuddy, setActiveBuddy] = useState<BuddyId>('alex');
  const [presence, setPresence] = useState<'online' | 'away' | 'na' | 'invisible'>('online');
  const [draft, setDraft] = useState('');
  const [shaking, setShaking] = useState(false);
  const [fileDialogOpen, setFileDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'doodle'>('chat');
  const [winkKind, setWinkKind] = useState<'knock' | 'star' | 'ball' | null>(null);
  const [teamsChannel, setTeamsChannel] = useState<'#general' | '#museum-retro-dev'>('#general');
  const [doodleColor, setDoodleColor] = useState('#7C3AED');

  // Skype call state
  const [inCall, setInCall] = useState(false);
  const [callSec, setCallSec] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [camOn, setCamOn] = useState(true);
  const [sharingScreen, setSharingScreen] = useState(false);

  const doodleRef = useRef<HTMLCanvasElement | null>(null);
  const doodleDrawRef = useRef<{ active: boolean; lx: number; ly: number }>({ active: false, lx: 0, ly: 0 });
  const callCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const [threads, setThreads] = useState<Record<BuddyId, MsgItem[]>>(() => {
    const out = {} as Record<BuddyId, MsgItem[]>;
    BUDDIES.forEach((b) => {
      out[b.id] = [
        {
          id: `init-${b.id}`,
          sender: 'buddy',
          text: b.greetingEn,
          ts: Date.now() - 120_000,
          giftFile: b.giftFile,
          channel: '#general',
        },
      ];
    });
    return out;
  });

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((x) => x !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // Skype call timer + reactive webcam waveform canvas
  useEffect(() => {
    if (!inCall) {
      setCallSec(0);
      return;
    }
    const tickId = window.setInterval(() => setCallSec((s) => s + 1), 1000);
    return () => window.clearInterval(tickId);
  }, [inCall]);

  useEffect(() => {
    if (!inCall || skin !== 'skype') return;
    const canvas = callCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let t = 0;
    const render = () => {
      t += 0.08;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = camOn ? '#0C4A6E' : '#0F172A';
      ctx.fillRect(0, 0, w, h);

      if (sharingScreen) {
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(22, 18, w - 44, h - 54);
        ctx.fillStyle = '#0078D4';
        ctx.fillRect(22, 18, w - 44, 18);
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 11px Segoe UI, sans-serif';
        ctx.fillText('Screen Share Preview — Windows Museum · Collector\'s Edition', 32, 31);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2 - 8, 38 + Math.sin(t) * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2 - 14, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2 + 24, 30, Math.PI, 0, false);
        ctx.fill();
      }

      // Voice waveform bars
      for (let i = 0; i < 18; i++) {
        const amp = micMuted ? 2 : 5 + Math.abs(Math.sin(t * 1.4 + i * 0.55)) * 18;
        ctx.fillStyle = micMuted ? '#64748B' : '#38BDF8';
        ctx.fillRect(w / 2 - 90 + i * 10, h - 18 - amp, 6, amp);
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [inCall, skin, camOn, micMuted, sharingScreen]);

  const appendMessage = (bId: BuddyId, msg: MsgItem) => {
    setThreads((prev) => ({
      ...prev,
      [bId]: [...(prev[bId] ?? []), msg],
    }));
  };

  const triggerShakeAlert = (kind: 'buzz' | 'nudge' | 'uhoh') => {
    if (kind === 'uhoh') playIcqUhOh();
    else if (kind === 'buzz') playYahooBuzz();
    else playMsnNudge();
    setShaking(false);
    window.setTimeout(() => setShaking(true), 10);
    schedule(() => setShaking(false), 540);
    completeQuest('q-messenger-buzz');
    appendMessage(activeBuddy, {
      id: `alert-${Date.now()}`,
      sender: 'me',
      text: kind === 'buzz' ? 'BUZZ!!!' : kind === 'nudge' ? 'Sent a Nudge!' : 'Uh-oh! Incoming message!',
      isAlert: true,
      ts: Date.now(),
      channel: teamsChannel,
    });
  };

  const triggerWink = (kind: 'knock' | 'star' | 'ball') => {
    playMsnNudge();
    setWinkKind(null);
    window.setTimeout(() => setWinkKind(kind), 10);
    schedule(() => setWinkKind(null), 2150);
  };

  const handleSend = () => {
    const clean = draft.trim();
    if (!clean) return;
    setDraft('');
    if (clean.toLowerCase() === '/buzz') {
      triggerShakeAlert(skin === 'msn' ? 'nudge' : skin === 'icq' ? 'uhoh' : 'buzz');
      return;
    }
    const isDino = skin === 'teams' && /\(windows\)/i.test(clean);
    appendMessage(activeBuddy, {
      id: `me-${Date.now()}`,
      sender: 'me',
      text: clean,
      ts: Date.now(),
      channel: teamsChannel,
      isDinoTribute: isDino,
    });
    const bId = activeBuddy;
    const buddy = BUDDIES.find((b) => b.id === bId) ?? BUDDIES[0];
    schedule(() => {
      if (skin === 'icq') playIcqUhOh();
      appendMessage(bId, {
        id: `bd-${Date.now()}`,
        sender: 'buddy',
        text: isFa
          ? `${buddy.handle}: پیامت رسید «${clean}»!`
          : `${buddy.handle}: Got "${clean}" loud and clear!`,
        ts: Date.now(),
        channel: teamsChannel,
      });
    }, 680);
  };

  const handleDoodleStrokeEnd = () => {
    if (!doodleDrawRef.current.active) return;
    doodleDrawRef.current.active = false;
    // Playful buddy doodle response on the same canvas
    schedule(() => {
      const c = doodleRef.current;
      if (!c) return;
      const g = c.getContext('2d');
      if (!g) return;
      const cx = 60 + Math.random() * (c.width - 120);
      const cy = 50 + Math.random() * (c.height - 100);
      g.strokeStyle = '#EC4899';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(cx, cy, 18, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(cx - 6, cy - 4, 2, 0, Math.PI * 2);
      g.arc(cx + 6, cy - 4, 2, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(cx, cy + 2, 9, 0.2, Math.PI - 0.2);
      g.stroke();
      playMsgNote(659, 880, 0.1, 'sine', 0.07, 0);
    }, 700);
  };

  const saveDoodlePng = () => {
    const c = doodleRef.current;
    if (!c) return;
    try {
      const url = c.toDataURL('image/png');
      const name = `Yahoo_Doodle_${Date.now().toString().slice(-4)}.png`;
      vfsCreateFile(VFS_IDS.pictures, name, url, 'image');
      emitOsNotification({
        title: isFa ? 'نقاشی ذخیره شد' : 'Doodle Saved',
        body: `C:\\Pictures\\${name}`,
        appName: 'Yahoo! Messenger 7.0',
        iconKind: 'system',
      });
    } catch {
      /* ignore */
    }
  };

  const buddyObj = BUDDIES.find((b) => b.id === activeBuddy) ?? BUDDIES[0];
  const visibleMsgs = useMemo(
    () =>
      (threads[activeBuddy] ?? []).filter((m) =>
        skin === 'teams' ? (m.channel ?? '#general') === teamsChannel : true,
      ),
    [threads, activeBuddy, skin, teamsChannel],
  );

  const isDarkTeams = skin === 'teams' && darkMode === 1;
  const nowPlayingText =
    media.title && media.isPlaying
      ? `Listening to: ${media.title} (${(media.activePlayer ?? 'WMP').toUpperCase()})`
      : isFa
        ? 'آماده چت و اشتراک فایل'
        : 'Available on Windows Live Messenger';

  const fmtCall = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className={`flex-1 min-h-0 flex flex-col relative overflow-hidden ${shaking ? 'msg-shaking' : ''} ${
        skin === 'icq'
          ? 'bg-[#C0C0C0] text-black font-sans text-[11px]'
          : skin === 'yahoo'
            ? 'bg-gradient-to-b from-[#F5F3FF] to-[#EDE9FE] text-slate-900 text-xs'
            : skin === 'msn'
              ? 'bg-gradient-to-b from-[#ECFEFF] to-[#E0F2FE] text-slate-900 text-xs'
              : skin === 'skype'
                ? 'bg-[#F0F9FF] text-slate-900 text-xs'
                : isDarkTeams
                  ? 'bg-[#1F1F2E] text-slate-100 text-xs'
                  : 'bg-[#F5F5FA] text-slate-900 text-xs'
      }`}
    >
      <style>{SHAKE_CSS}</style>

      {/* MSN Full-Chat Animated SVG Wink Overlay */}
      {winkKind && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
          <div className="wink-anim p-4 rounded-2xl bg-white/95 border-2 border-[#0891B2] shadow-2xl flex flex-col items-center gap-1.5">
            {winkKind === 'knock' && (
              <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
                <rect x="14" y="6" width="36" height="52" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="2" />
                <circle cx="42" cy="34" r="3" fill="#FACC15" />
                <path d="M8 20l10 4M8 32h10M8 44l10-4" stroke="#0891B2" strokeWidth="3" strokeLinecap="round" />
              </svg>
            )}
            {winkKind === 'star' && (
              <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
                <polygon points="32,4 40,22 60,24 45,38 49,58 32,48 15,58 19,38 4,24 24,22" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
              </svg>
            )}
            {winkKind === 'ball' && (
              <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r="24" fill="#06B6D4" stroke="#155E75" strokeWidth="2.5" />
                <path d="M12 28 Q32 10 52 28M12 36 Q32 54 52 36" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
              </svg>
            )}
            <span className="font-bold text-xs text-[#0E7490]">
              {winkKind === 'knock' ? 'Knock Knock!' : winkKind === 'star' ? 'Dancing Retro Star!' : 'Bouncing Pixel Ball!'}
            </span>
          </div>
        </div>
      )}

      {/* Top Era Identity Bar */}
      <div
        className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0"
        style={{
          background:
            skin === 'icq'
              ? '#D4D0C8'
              : skin === 'yahoo'
                ? 'linear-gradient(180deg, #6D28D9 0%, #4C1D95 100%)'
                : skin === 'msn'
                  ? 'linear-gradient(180deg, #22D3EE 0%, #0891B2 55%, #0E7490 100%)'
                  : skin === 'skype'
                    ? '#00AFF0'
                    : '#464775',
          color: skin === 'icq' ? '#000000' : '#FFFFFF',
          borderBottom: skin === 'icq' ? '2px solid #808080' : '1px solid rgba(255,255,255,0.2)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {skin === 'icq' && <IcqFlowerSvg online={presence !== 'invisible'} size={20} />}
          {skin === 'msn' && <MsnTwinSvg status={presence === 'na' ? 'away' : 'online'} size={22} />}
          {skin === 'yahoo' && (
            <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#4C1D95] font-black text-[11px]">Y!</span>
          )}
          {skin === 'skype' && (
            <span className="w-6 h-6 rounded-full bg-white text-[#00AFF0] font-black text-xs flex items-center justify-center">S</span>
          )}
          {skin === 'teams' && (
            <span className="w-6 h-6 rounded bg-white/20 text-white font-black text-xs flex items-center justify-center">T</span>
          )}
          <div className="min-w-0">
            <div className="font-bold truncate leading-tight">
              {myName}{' '}
              {skin === 'icq' && <span className="font-mono font-normal opacity-80">(#104892)</span>}
            </div>
            <div className="text-[10px] opacity-90 truncate">
              {skin === 'msn'
                ? nowPlayingText
                : skin === 'yahoo'
                  ? 'Yahoo! Messenger 7.0 — IMVironment Active'
                  : skin === 'skype'
                    ? 'Skype — Voice & Video Ready'
                    : skin === 'teams'
                      ? `Microsoft Teams · ${teamsChannel}`
                      : 'ICQ 98b — Mirabilis Classic'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={presence}
            onChange={(e) => setPresence(e.target.value as typeof presence)}
            className="text-[10.5px] px-1.5 py-0.5 rounded bg-white text-black border border-black/25 cursor-pointer"
          >
            <option value="online">Online</option>
            <option value="away">Away</option>
            <option value="na">N/A</option>
            <option value="invisible">Invisible</option>
          </select>
          {skin === 'skype' && (
            <button
              type="button"
              onClick={() => {
                if (!inCall) playSkypeRing();
                setInCall((v) => !v);
              }}
              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold cursor-pointer ${
                inCall ? 'bg-rose-600 text-white' : 'bg-emerald-500 text-white'
              }`}
            >
              {inCall ? 'End Call' : 'Call'}
            </button>
          )}
        </div>
      </div>

      {/* Main Split Body */}
      <div className={`flex-1 min-h-0 flex ${compact ? 'flex-col' : 'flex-row'} overflow-hidden`}>
        {/* Left Buddy / Channel Rail */}
        <div
          className={`${
            compact ? 'max-h-[110px] border-b' : 'w-44 border-e'
          } shrink-0 overflow-y-auto p-1.5 space-y-1 ${
            skin === 'icq'
              ? 'bg-[#D4D0C8] border-[#808080]'
              : isDarkTeams
                ? 'bg-[#171724] border-white/10'
                : 'bg-white/75 border-black/10'
          }`}
        >
          {skin === 'teams' && (
            <div className="pb-1 mb-1 border-b border-current/10 space-y-0.5">
              {(['#general', '#museum-retro-dev'] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setTeamsChannel(ch)}
                  className={`w-full text-start px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    teamsChannel === ch ? 'bg-[#464775] text-white' : 'hover:bg-current/10'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          )}

          {BUDDIES.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setActiveBuddy(b.id)}
              className={`w-full text-start px-2 py-1.5 rounded flex items-center gap-1.5 cursor-pointer ${
                activeBuddy === b.id
                  ? skin === 'icq'
                    ? 'bg-[#000080] text-white font-bold'
                    : skin === 'skype'
                      ? 'bg-[#00AFF0]/20 font-bold text-[#0369A1]'
                      : skin === 'msn'
                        ? 'bg-[#0891B2]/20 font-bold text-[#0E7490]'
                        : 'bg-[#6D28D9]/15 font-bold'
                  : 'hover:bg-black/5'
              }`}
            >
              {skin === 'icq' ? (
                <IcqFlowerSvg online size={13} />
              ) : (
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: b.color }} />
              )}
              <span className="truncate text-[11px]">
                {b.handle}
                {skin === 'icq' ? ` (${b.uin})` : ''}
              </span>
            </button>
          ))}
        </div>

        {/* Right Conversation / Call / Doodle Workspace */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          {/* Yahoo! Doodle Tab Switcher */}
          {skin === 'yahoo' && (
            <div className="px-2 py-1 bg-[#EDE9FE] border-b border-purple-200 flex items-center justify-between gap-2 shrink-0 text-[11px]">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('chat')}
                  className={`px-2.5 py-0.5 rounded font-semibold cursor-pointer ${
                    activeTab === 'chat' ? 'bg-[#6D28D9] text-white' : 'hover:bg-purple-200'
                  }`}
                >
                  Chat
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('doodle')}
                  className={`px-2.5 py-0.5 rounded font-semibold cursor-pointer ${
                    activeTab === 'doodle' ? 'bg-[#6D28D9] text-white' : 'hover:bg-purple-200'
                  }`}
                >
                  Shared Doodle
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => triggerShakeAlert('buzz')}
                  className="px-2 py-0.5 rounded bg-[#FACC15] text-[#4C1D95] font-black cursor-pointer"
                >
                  BUZZ!!!
                </button>
                <button
                  type="button"
                  onClick={() => setFileDialogOpen(true)}
                  className="px-2 py-0.5 rounded bg-white border border-purple-300 cursor-pointer"
                >
                  Send File
                </button>
              </div>
            </div>
          )}

          {/* Skype Voice/Video Call View */}
          {skin === 'skype' && inCall ? (
            <div className="flex-1 min-h-0 bg-[#0F172A] text-white flex flex-col items-center justify-between p-3 gap-2">
              <div className="text-xs font-semibold flex items-center gap-2">
                <span>{buddyObj.handle}</span>
                <span className="px-2 py-0.5 rounded-full bg-white/15 font-mono">{fmtCall(callSec)}</span>
              </div>
              <canvas
                ref={callCanvasRef}
                width={380}
                height={180}
                className="w-full max-w-[420px] rounded-xl border border-sky-400/40 block"
              />
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setMicMuted((v) => !v)}
                  className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${micMuted ? 'bg-amber-600' : 'bg-white/15'}`}
                >
                  {micMuted ? 'Unmute Mic' : 'Mute Mic'}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOn((v) => !v)}
                  className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${!camOn ? 'bg-amber-600' : 'bg-white/15'}`}
                >
                  {camOn ? 'Cam Off' : 'Cam On'}
                </button>
                <button
                  type="button"
                  onClick={() => setSharingScreen((v) => !v)}
                  className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${sharingScreen ? 'bg-sky-600' : 'bg-white/15'}`}
                >
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => setInCall(false)}
                  className="px-3.5 py-1 rounded-full bg-rose-600 hover:bg-rose-500 font-bold cursor-pointer"
                >
                  End Call
                </button>
              </div>
            </div>
          ) : skin === 'yahoo' && activeTab === 'doodle' ? (
            <div className="flex-1 min-h-0 p-2 flex flex-col gap-2 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1">
                  {['#7C3AED', '#DC2626', '#2563EB', '#16A34A', '#111827'].map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setDoodleColor(col)}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                        doodleColor === col ? 'border-black scale-110' : 'border-white'
                      }`}
                      style={{ background: col }}
                      aria-label={col}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const c = doodleRef.current;
                      c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
                    }}
                    className="px-2 py-0.5 rounded border border-slate-300 cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={saveDoodlePng}
                    className="px-2.5 py-0.5 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Save .PNG
                  </button>
                </div>
              </div>
              <canvas
                ref={doodleRef}
                width={440}
                height={230}
                onPointerDown={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  doodleDrawRef.current = {
                    active: true,
                    lx: ((e.clientX - r.left) / r.width) * e.currentTarget.width,
                    ly: ((e.clientY - r.top) / r.height) * e.currentTarget.height,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!doodleDrawRef.current.active) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  const x = ((e.clientX - r.left) / r.width) * e.currentTarget.width;
                  const y = ((e.clientY - r.top) / r.height) * e.currentTarget.height;
                  const g = e.currentTarget.getContext('2d');
                  if (g) {
                    g.strokeStyle = doodleColor;
                    g.lineWidth = 3.5;
                    g.lineCap = 'round';
                    g.beginPath();
                    g.moveTo(doodleDrawRef.current.lx, doodleDrawRef.current.ly);
                    g.lineTo(x, y);
                    g.stroke();
                  }
                  doodleDrawRef.current.lx = x;
                  doodleDrawRef.current.ly = y;
                }}
                onPointerUp={handleDoodleStrokeEnd}
                onPointerCancel={handleDoodleStrokeEnd}
                className="flex-1 w-full bg-[#FFFDF7] border-2 border-purple-300 rounded cursor-crosshair touch-none"
              />
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
              {visibleMsgs.map((m) => {
                const aud = m.audibleId ? AUDIBLES.find((a) => a.id === m.audibleId) : null;
                return (
                  <div key={m.id} className={`flex flex-col ${m.sender === 'me' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[85%] px-2.5 py-1.5 rounded-lg ${
                        m.isAlert
                          ? 'bg-amber-100 text-amber-900 border border-amber-400 font-black'
                          : skin === 'icq'
                            ? m.sender === 'me'
                              ? 'bg-[#DBEAFE] border border-[#000080] text-black rounded-none'
                              : 'bg-white border border-[#808080] text-black rounded-none'
                            : m.sender === 'me'
                              ? skin === 'skype'
                                ? 'bg-[#00AFF0] text-white'
                                : skin === 'msn'
                                  ? 'bg-[#0891B2] text-white'
                                  : skin === 'teams'
                                    ? 'bg-[#464775] text-white'
                                    : 'bg-[#6D28D9] text-white'
                              : isDarkTeams
                                ? 'bg-[#2B2B3F] text-slate-100 border border-white/10'
                                : 'bg-white text-slate-900 border border-black/10'
                      }`}
                    >
                      {aud ? (
                        <div className="flex items-center gap-2 font-bold">
                          <span style={{ color: aud.color }}>{aud.svg}</span>
                          <span>Audible: {isFa ? aud.labelFa : aud.labelEn}</span>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap leading-snug">{m.text}</div>
                      )}
                      {m.sentFileName && (
                        <div className="mt-1 text-[10px] font-mono opacity-85">File: {m.sentFileName}</div>
                      )}
                      {m.isDinoTribute && (
                        <div className="mt-2 p-2 rounded bg-white text-slate-900 border border-indigo-300 flex items-center gap-2">
                          <svg width="34" height="34" viewBox="0 0 24 24" fill="#16A34A" aria-hidden="true">
                            <rect x="9" y="3" width="9" height="6" />
                            <rect x="13" y="4.5" width="2" height="2" fill="#FFFFFF" />
                            <rect x="7" y="9" width="7" height="8" />
                            <rect x="4" y="11" width="3" height="3" />
                            <rect x="8" y="17" width="2" height="4" />
                            <rect x="12" y="17" width="2" height="4" />
                          </svg>
                          <span className="text-[10.5px] font-bold">Retro Dino Tribute Unlocked!</span>
                        </div>
                      )}
                      {m.giftFile && !m.giftFile.accepted && (
                        <button
                          type="button"
                          onClick={() => {
                            vfsCreateFile(VFS_IDS.documents, m.giftFile!.fileName, m.giftFile!.content, 'text');
                            setThreads((prev) => ({
                              ...prev,
                              [activeBuddy]: prev[activeBuddy].map((x) =>
                                x.id === m.id && x.giftFile
                                  ? { ...x, giftFile: { ...x.giftFile, accepted: true } }
                                  : x,
                              ),
                            }));
                            emitOsNotification({
                              title: 'File Saved',
                              body: `C:\\Documents\\${m.giftFile!.fileName}`,
                              appName: 'Messenger',
                              iconKind: 'system',
                            });
                          }}
                          className="mt-1.5 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Save {m.giftFile.fileName}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Era Quick Actions Bar (Audibles / Winks / Uh-oh / Nudge) */}
          {skin === 'yahoo' && (
            <div className="px-2 py-1 border-t border-purple-200 bg-purple-50 flex items-center gap-1 overflow-x-auto shrink-0">
              {AUDIBLES.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    a.jingle();
                    appendMessage(activeBuddy, {
                      id: `aud-${Date.now()}`,
                      sender: 'me',
                      text: a.labelEn,
                      audibleId: a.id,
                      ts: Date.now(),
                    });
                  }}
                  title={isFa ? a.labelFa : a.labelEn}
                  className="p-1 rounded bg-white border border-purple-200 hover:bg-purple-100 cursor-pointer shrink-0"
                  style={{ color: a.color }}
                >
                  {a.svg}
                </button>
              ))}
            </div>
          )}

          {skin === 'msn' && (
            <div className="px-2 py-1 border-t border-cyan-200 bg-cyan-50 flex flex-wrap items-center gap-1.5 shrink-0 text-[10.5px]">
              <button
                type="button"
                onClick={() => triggerShakeAlert('nudge')}
                className="px-2 py-0.5 rounded bg-[#0891B2] text-white font-bold cursor-pointer"
              >
                Nudge
              </button>
              <button type="button" onClick={() => triggerWink('knock')} className="px-2 py-0.5 rounded bg-white border border-cyan-300 cursor-pointer">Wink: Knock</button>
              <button type="button" onClick={() => triggerWink('star')} className="px-2 py-0.5 rounded bg-white border border-cyan-300 cursor-pointer">Wink: Star</button>
              <button type="button" onClick={() => triggerWink('ball')} className="px-2 py-0.5 rounded bg-white border border-cyan-300 cursor-pointer">Wink: Ball</button>
            </div>
          )}

          {/* Composer */}
          <div className={`p-2 border-t flex items-center gap-1.5 shrink-0 ${isDarkTeams ? 'border-white/10 bg-[#181826]' : 'border-black/15 bg-white/85'}`}>
            {skin === 'icq' && (
              <button
                type="button"
                onClick={() => triggerShakeAlert('uhoh')}
                className="px-2 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
              >
                Uh-oh!
              </button>
            )}
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={
                skin === 'teams'
                  ? 'Type a message or (Windows)...'
                  : isFa
                    ? 'پیام بنویسید...'
                    : 'Type a message...'
              }
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-slate-300 bg-white text-black outline-none select-text"
            />
            <button
              type="button"
              onClick={handleSend}
              className={`px-3 py-1.5 font-bold cursor-pointer ${
                skin === 'icq'
                  ? 'bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040]'
                  : 'rounded bg-[#0067C0] text-white'
              }`}
            >
              {isFa ? 'ارسال' : 'Send'}
            </button>
          </div>
        </div>
      </div>

      {fileDialogOpen && (
        <VfsFileDialog
          open
          mode="open"
          era={era}
          isFa={isFa}
          initialDirId={VFS_IDS.documents}
          filter="all"
          onCancel={() => setFileDialogOpen(false)}
          onConfirm={({ fileName }) => {
            appendMessage(activeBuddy, {
              id: `me-f-${Date.now()}`,
              sender: 'me',
              text: isFa ? 'فایل ارسال شد:' : 'Sent file:',
              sentFileName: fileName,
              ts: Date.now(),
            });
            setFileDialogOpen(false);
          }}
        />
      )}
    </div>
  );
};

export const RetroMessengerCompactSurface = RetroMessengerSurface;

export const RetroMessengerApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [open, setOpen] = useState(false);
  const [overrideSkin, setOverrideSkin] = useState<MessengerSkin | undefined>(undefined);

  const win = useWindowDragResize({
    open,
    defaultWidth: 720,
    defaultHeight: 540,
    minWidth: 380,
    minHeight: 340,
  });

  useEffect(() => {
    const onOpen = (e: Event) => {
      const sk = (e as CustomEvent<{ skin?: MessengerSkin }>).detail?.skin;
      setOverrideSkin(sk);
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(MESSENGER_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(MESSENGER_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  if (!open) return null;

  const activeSkin = overrideSkin ?? skinForEra(era);
  const titleLabel =
    activeSkin === 'icq'
      ? 'ICQ 98b'
      : activeSkin === 'yahoo'
        ? 'Yahoo! Messenger 7.0'
        : activeSkin === 'msn'
          ? 'Windows Live Messenger 2009'
          : activeSkin === 'skype'
            ? 'Skype'
            : 'Microsoft Teams';

  return (
    <div
      data-testid="retro-messenger-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className={`flex flex-col overflow-hidden shadow-2xl border ${
        activeSkin === 'icq'
          ? 'border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] bg-[#C0C0C0]'
          : activeSkin === 'teams'
            ? 'border-indigo-400/50 rounded-xl bg-[#F5F5FA]'
            : activeSkin === 'msn'
              ? 'border-cyan-300 rounded-xl bg-[#ECFEFF]'
              : activeSkin === 'skype'
                ? 'border-sky-300 rounded-xl bg-[#F0F9FF]'
                : 'border-purple-400/60 rounded-xl bg-[#F5F3FF]'
      }`}
    >
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between shrink-0 select-none text-xs font-bold cursor-move text-white"
        style={{
          background:
            activeSkin === 'icq'
              ? 'linear-gradient(90deg, #000080 0%, #1084D0 100%)'
              : activeSkin === 'yahoo'
                ? 'linear-gradient(90deg, #4C1D95 0%, #6D28D9 100%)'
                : activeSkin === 'msn'
                  ? 'linear-gradient(90deg, #0E7490 0%, #06B6D4 100%)'
                  : activeSkin === 'skype'
                    ? '#00AFF0'
                    : '#464775',
        }}
      >
        <span className="flex items-center gap-2 truncate">
          {activeSkin === 'icq' && <IcqFlowerSvg online size={14} />}
          {activeSkin === 'msn' && <MsnTwinSvg status="online" size={16} />}
          <span>{titleLabel}</span>
        </span>
        <div className="flex items-center gap-1" data-no-drag="true">
          <button
            type="button"
            onClick={win.toggleMaximize}
            aria-label="Maximize"
            className="w-6 h-5 flex items-center justify-center hover:bg-white/20 rounded cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4">
              <rect x="1.5" y="1.5" width="7" height="7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={isFa ? 'بستن' : 'Close Messenger'}
            className="w-6 h-5 flex items-center justify-center hover:bg-red-600 rounded cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
      </div>

      <RetroMessengerSurface overrideSkin={activeSkin} />
      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} />}
    </div>
  );
};
