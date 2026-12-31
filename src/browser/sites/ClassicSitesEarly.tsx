import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ClassicSiteRenderProps } from '../browserTypes';
import { CLASSIC_SITES_CATALOG } from '../classicWebRegistry';
import {
  createGeoCitiesMidiPlayer,
  GEOCITIES_MIDI_TRACKS,
  playPcSpeakerBell,
} from '../retroBrowserAudio';
import {
  NeXTcubeServerSvg,
  PixelBlinkingNewSvg,
  PixelDownloadArrowSvg,
  PixelFolderSvg,
  PixelGlobeSvg,
  PixelMailSvg,
  PixelUnderConstructionSvg,
  RetroMoodAvatarSvg,
} from './ClassicPixelArt';

/* ========================================================================= */
/* 1. BBS 1985 — HARDWARE MODEM LEDS, ANSI ART GALLERY & LIVE #LOBBY CHAT    */
/* ========================================================================= */

interface BbsPost {
  id: string;
  author: string;
  date: string;
  subject: string;
  body: string;
}

interface LobbyMsg {
  id: string;
  nick: string;
  color: string;
  text: string;
}

const BBS_POSTS_KEY = 'win_sim_bbs_posts_v1';
const BBS_SCORE_KEY = 'win_sim_bbs_lander_best_v1';

const DEFAULT_BBS_POSTS: BbsPost[] = [
  { id: 'bp-1', author: 'SYSOP_DAVE', date: '11-20-85', subject: 'Microsoft Windows 1.0 Released!', body: 'Picked up Windows 1.01 on five 5.25" floppies today. Tiled windows look wild on EGA!' },
  { id: 'bp-2', author: 'HAYES_2400', date: '11-22-85', subject: 'Dont pick up the kitchen phone!', body: 'Lost a 45-min XMODEM download at 96% when mom called Aunt Linda. Classic!' },
  { id: 'bp-3', author: 'DOS_WIZARD', date: '11-25-85', subject: '640KB RAM debate', body: 'Seriously, who would ever need more than 640KB of conventional memory?' },
  { id: 'bp-4', author: 'ASCII_ARTIST', date: '11-28-85', subject: 'New ANSI Gallery uploaded!', body: 'Check option [6] for CGA/EGA sunset & shuttle ANSI artwork!' },
];

const BBS_BANNER = [
  '╔════════════════════════════════════════════════════╗',
  '║  WINDOWS-NET BBS  ·  NODE #1  ·  EST. NOV 1985     ║',
  '║  2400 BAUD (COM1,N,8,1)  ·  640KB RAM  ·  DOS 3.1  ║',
  '╚════════════════════════════════════════════════════╝',
  'CONNECT 2400 — CARRIER DETECTED — WELCOME CALLER!',
].join('\n');

const BBS_FILES = [
  {
    id: 'win1',
    name: 'WIN1_GUIDE.TXT',
    size: '2.1 KB',
    packets: 6,
    content: [
      '╔══ MICROSOFT WINDOWS 1.01 QUICK GUIDE (1985) ══╗',
      '║ • Windows tile cleanly — zero overlap!        ║',
      '║ • Includes MS-DOS Exec, Clock, Reversi, Paint ║',
      '║ • Spec: 8088 CPU, 256KB RAM, 2× Floppy Drives ║',
      '╚═══════════════════════════════════════════════╝',
    ].join('\n'),
  },
  {
    id: 'castle',
    name: 'ASCII_CASTLE.ANS',
    size: '1.4 KB',
    packets: 4,
    content: [
      '      |>>>                    |>>>',
      '      |                       |',
      '  _  _|_  _               _  _|_  _',
      ' |;|_|;|_|;|             |;|_|;|_|;|',
      ' \\\\.    .  /   WINDOWS-NET \\\\.    .  /',
      '   ||:   |      BBS ’85      ||:   |',
      '   ||:  :|__[   1 9 8 5   ]__|:  . |',
    ].join('\n'),
  },
  {
    id: 'clock',
    name: 'CLOCK.BAS',
    size: '0.8 KB',
    packets: 3,
    content: [
      '10 CLS : KEY OFF',
      '20 PRINT "=== 1985 GW-BASIC DIGITAL CLOCK ==="',
      '30 LOCATE 10, 30 : PRINT TIME$',
      '40 FOR I = 1 TO 1500 : NEXT I',
      '50 IF INKEY$ = "" THEN GOTO 30',
      '60 PRINT "BYE FROM 2400 BAUD!" : END',
    ].join('\n'),
  },
];

const ANSI_GALLERY = [
  {
    title: 'Sunset Over Silicon Valley (1985)',
    rows: [
      { bg: '#1D1B4B', fg: '#F472B6', text: '░▒▓██████████████████████████████████████▓▒░' },
      { bg: '#4C1D95', fg: '#FB923C', text: '░▒▓█           ╭────────────╮           █▓▒░' },
      { bg: '#7E22CE', fg: '#FACC15', text: '░▒▓█         ╭─┤ ██████████ ├─╮         █▓▒░' },
      { bg: '#BE185D', fg: '#FDE047', text: '░▒▓█        ╱  ╰────────────╯  ╲        █▓▒░' },
      { bg: '#EA580C', fg: '#FFFFFF', text: '▁▁▂▃▄▅▆▇██████  SILICON VALLEY  ██████▇▆▅▄▃▂' },
      { bg: '#0F172A', fg: '#38BDF8', text: '≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈  CGA/EGA 1985  ≈≈≈≈≈≈≈≈≈≈≈≈≈' },
    ],
  },
  {
    title: 'IBM PC/AT Blueprint Schematic',
    rows: [
      { bg: '#002B66', fg: '#93C5FD', text: '╔══════════════════════════════════════════╗' },
      { bg: '#002B66', fg: '#FFFFFF', text: '║  ┌──────────────────┐   ┌─────────────┐  ║' },
      { bg: '#002B66', fg: '#60A5FA', text: '║  │  80286 @ 6 MHz   │   │ 5.25" FLOPPY│  ║' },
      { bg: '#002B66', fg: '#FACC15', text: '║  │   640 KB RAM     │   │ [═════════] │  ║' },
      { bg: '#002B66', fg: '#34D399', text: '║  └──────────────────┘   └─────────────┘  ║' },
      { bg: '#002B66', fg: '#93C5FD', text: '╚══════════════ IBM PC/AT 1984 ════════════╝' },
    ],
  },
  {
    title: 'Cyber Space Shuttle Launch',
    rows: [
      { bg: '#020617', fg: '#38BDF8', text: '     *         ▲         *            .     ' },
      { bg: '#020617', fg: '#E2E8F0', text: '        .     ╱█╲             *             ' },
      { bg: '#020617', fg: '#FFFFFF', text: '             │███│       .                  ' },
      { bg: '#020617', fg: '#94A3B8', text: '        *   ╱│███│╲                         ' },
      { bg: '#020617', fg: '#FB923C', text: '             ▓▒░▒▓     LIFTOFF 1985!        ' },
      { bg: '#020617', fg: '#FACC15', text: '            ░▒▓█▓▒░                         ' },
    ],
  },
];

type BbsView = 'menu' | 'bulletins' | 'board' | 'files' | 'game' | 'ansi' | 'lobby' | 'sysop';

export const Bbs1985Site: React.FC<ClassicSiteRenderProps> = ({
  lang,
  isMuted,
  navigate,
  userProfile,
}) => {
  const isFa = lang === 'fa';
  const [bannerChars, setBannerChars] = useState(0);
  const [view, setView] = useState<BbsView>('menu');
  const [cmdText, setCmdText] = useState('');
  const [termLog, setTermLog] = useState<string[]>([]);
  const [txFlash, setTxFlash] = useState(false);
  const [rxFlash, setRxFlash] = useState(true);
  const [ansiIdx, setAnsiIdx] = useState(0);

  // Live #LOBBY chat room
  const [lobbyMsgs, setLobbyMsgs] = useState<LobbyMsg[]>([
    { id: 'lm-1', nick: '@SysOp_Dave', color: '#38BDF8', text: 'Welcome to #LOBBY! Only 2 callers allowed on Node #1.' },
    { id: 'lm-2', nick: '@TurboPascal85', color: '#FACC15', text: 'Compiling my new BBS door game in 14 seconds! Blazing fast!' },
  ]);
  const [lobbyInput, setLobbyInput] = useState('');

  // Persisted message board
  const [posts, setPosts] = useState<BbsPost[]>(() => {
    try {
      const raw = localStorage.getItem(BBS_POSTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
    return DEFAULT_BBS_POSTS;
  });
  const [postAuthor, setPostAuthor] = useState(userProfile?.displayName || 'GUEST_85');
  const [postSubject, setPostSubject] = useState('');
  const [postBody, setPostBody] = useState('');

  // XMODEM state
  const [transferring, setTransferring] = useState<{ fileId: string; packet: number; total: number } | null>(null);
  const [downloadedFileId, setDownloadedFileId] = useState<string | null>(null);
  const transferRef = useRef<number | null>(null);

  // Lunar Lander state
  const [lander, setLander] = useState({
    alt: 100,
    vel: 18,
    fuel: 25,
    turn: 1,
    status: 'playing' as 'playing' | 'landed' | 'crashed',
  });
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BBS_SCORE_KEY)) || 0;
    } catch {
      return 0;
    }
  });

  const pulseTx = () => {
    setTxFlash(true);
    window.setTimeout(() => setTxFlash(false), 180);
  };

  useEffect(() => {
    if (bannerChars >= BBS_BANNER.length) {
      setRxFlash(false);
      return;
    }
    setRxFlash(true);
    const id = window.setTimeout(() => {
      setBannerChars((c) => Math.min(BBS_BANNER.length, c + 7));
    }, 16);
    return () => window.clearTimeout(id);
  }, [bannerChars]);

  useEffect(() => {
    return () => {
      if (transferRef.current !== null) window.clearInterval(transferRef.current);
    };
  }, []);

  const pushLog = (line: string) => setTermLog((prev) => [...prev.slice(-3), line]);

  const handleSubmitPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postSubject.trim() || !postBody.trim()) return;
    pulseTx();
    const next: BbsPost = {
      id: `bp-${Date.now()}`,
      author: (postAuthor.trim() || 'GUEST_85').slice(0, 18).toUpperCase(),
      date: '11-29-85',
      subject: postSubject.trim().slice(0, 50),
      body: postBody.trim().slice(0, 220),
    };
    const updated = [next, ...posts];
    setPosts(updated);
    try {
      localStorage.setItem(BBS_POSTS_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
    setPostSubject('');
    setPostBody('');
    playPcSpeakerBell(isMuted);
    pushLog(`POSTED: "${next.subject}"`);
  };

  const handleLobbySend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = lobbyInput.trim();
    if (!text) return;
    pulseTx();
    const myNick = (userProfile?.displayName || 'CALLER_85').replace(/\s+/g, '_').slice(0, 16);
    setLobbyMsgs((prev) => [
      ...prev.slice(-14),
      { id: `lm-u-${Date.now()}`, nick: `@${myNick}`, color: '#39FF88', text },
    ]);
    setLobbyInput('');
    window.setTimeout(() => {
      setRxFlash(true);
      const lower = text.toLowerCase();
      const reply = lower.includes('windows')
        ? { nick: '@SysOp_Dave', color: '#38BDF8', text: 'Have you tried that new Windows 1.0 tiled desktop? Wild stuff!' }
        : lower.includes('modem') || lower.includes('2400')
          ? { nick: '@TurboPascal85', color: '#FACC15', text: 'Whoa, you have a 2400 baud modem?! Rich!' }
          : { nick: '@SysOp_Dave', color: '#38BDF8', text: 'Copy that! Watch out for call waiting on the kitchen line ;)' };
      setLobbyMsgs((prev) => [...prev.slice(-14), { id: `lm-b-${Date.now()}`, ...reply }]);
      playPcSpeakerBell(isMuted);
      window.setTimeout(() => setRxFlash(false), 200);
    }, 520);
  };

  const startXmodem = (file: (typeof BBS_FILES)[number]) => {
    pulseTx();
    setRxFlash(true);
    if (transferRef.current !== null) window.clearInterval(transferRef.current);
    setDownloadedFileId(null);
    setTransferring({ fileId: file.id, packet: 1, total: file.packets });
    let cur = 1;
    transferRef.current = window.setInterval(() => {
      cur += 1;
      if (cur > file.packets) {
        if (transferRef.current !== null) {
          window.clearInterval(transferRef.current);
          transferRef.current = null;
        }
        setTransferring(null);
        setRxFlash(false);
        setDownloadedFileId(file.id);
        playPcSpeakerBell(isMuted);
        pushLog(`XMODEM OK: ${file.name}`);
      } else {
        setTransferring({ fileId: file.id, packet: cur, total: file.packets });
      }
    }, 220);
  };

  const applyBurn = (burn: number) => {
    pulseTx();
    if (lander.status !== 'playing') return;
    const actualBurn = Math.min(burn, lander.fuel);
    const nextVel = Math.max(1, lander.vel + 6 - actualBurn);
    const nextAlt = Math.max(0, lander.alt - nextVel);
    const nextFuel = lander.fuel - actualBurn;

    if (nextAlt <= 0 || lander.turn >= 4) {
      const landed = nextVel <= 8;
      if (landed) {
        playPcSpeakerBell(isMuted);
        const score = 100 + nextFuel * 5 + Math.max(0, 10 - nextVel) * 10;
        if (score > bestScore) {
          setBestScore(score);
          try {
            localStorage.setItem(BBS_SCORE_KEY, String(score));
          } catch {
            /* ignore */
          }
        }
      }
      setLander({ alt: 0, vel: nextVel, fuel: nextFuel, turn: lander.turn, status: landed ? 'landed' : 'crashed' });
      return;
    }
    setLander({ alt: nextAlt, vel: nextVel, fuel: nextFuel, turn: lander.turn + 1, status: 'playing' });
  };

  const runCommand = (raw: string) => {
    pulseTx();
    const cmd = raw.trim().toUpperCase();
    if (!cmd) return;
    if (cmd === '1') setView('bulletins');
    else if (cmd === '2') setView('board');
    else if (cmd === '3') setView('files');
    else if (cmd === '4') setView('game');
    else if (cmd === '5' || cmd === 'SYSOP') {
      playPcSpeakerBell(isMuted);
      setView('sysop');
    } else if (cmd === '6' || cmd === 'ANSI') setView('ansi');
    else if (cmd === '7' || cmd === 'LOBBY' || cmd === 'CHAT') setView('lobby');
    else if (cmd === 'CLS') {
      setTermLog([]);
      setView('menu');
    } else if (cmd === 'WHO') pushLog(`ONLINE: [1] ${userProfile?.displayName || 'GUEST_85'} @ 2400  [2] @SysOp_Dave`);
    else if (cmd === 'WWW') navigate('http://info.cern.ch');
    else pushLog(`CMDS: 1..7, WHO, SYSOP, ANSI, LOBBY, CLS, WWW`);
    setCmdText('');
  };

  const activeFile = BBS_FILES.find((f) => f.id === downloadedFileId);
  const currentArt = ANSI_GALLERY[ansiIdx];

  return (
    <div
      className="min-h-full w-full p-2.5 sm:p-4 font-mono text-[11.5px] sm:text-[12.5px] leading-relaxed select-text overflow-x-hidden"
      style={{
        background: 'radial-gradient(circle at 50% 25%, #072620 0%, #031210 60%, #010806 100%)',
        color: '#39FF88',
        textShadow: '0 0 6px rgba(57,255,136,0.35)',
      }}
    >
      <div className="max-w-3xl mx-auto space-y-2.5">
        {/* Hardware Hayes Modem LED Status Strip */}
        <div className="flex items-center justify-between gap-2 px-3 py-1 bg-[#141414] border-2 border-[#3A3A3A] text-[9.5px] tracking-widest overflow-x-auto scrollbar-none">
          <span className="text-[#9CA3AF] font-bold shrink-0">HAYES SMARTMODEM 2400</span>
          <div className="flex items-center gap-3 shrink-0">
            {[
              { label: 'PWR', on: true, color: '#EF4444' },
              { label: 'TX', on: txFlash, color: '#FACC15' },
              { label: 'RX', on: rxFlash || Boolean(transferring), color: '#22C55E' },
              { label: 'CD', on: true, color: '#22C55E' },
              { label: 'OH', on: true, color: '#EF4444' },
            ].map((led) => (
              <span key={led.label} className="inline-flex items-center gap-1 text-[#D1D5DB]">
                <span
                  className="inline-block w-2 h-2 rounded-full border border-black"
                  style={{
                    backgroundColor: led.on ? led.color : '#2B2B2B',
                    boxShadow: led.on ? `0 0 6px ${led.color}` : 'none',
                  }}
                />
                {led.label}
              </span>
            ))}
          </div>
        </div>

        {/* CP437 Banner */}
        <div className="p-2.5 border border-[#00E5FF]/55 bg-[#02120F] overflow-x-auto">
          <pre className="m-0 text-[10px] sm:text-[11.5px] text-[#00E5FF] whitespace-pre leading-snug">
            {BBS_BANNER.slice(0, bannerChars)}
            {bannerChars < BBS_BANNER.length && <span className="animate-pulse">█</span>}
          </pre>
          {bannerChars < BBS_BANNER.length && (
            <button
              type="button"
              onClick={() => setBannerChars(BBS_BANNER.length)}
              className="mt-1.5 px-2 py-0.5 text-[10px] border border-[#00E5FF]/60 bg-black text-[#00E5FF] cursor-pointer"
            >
              [Skip Stream]
            </button>
          )}
        </div>

        {/* 7-Item Touch Menu */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
          {[
            { id: 'bulletins' as BbsView, key: '1', label: isFa ? 'بولتن‌ها' : 'Bulletins' },
            { id: 'board' as BbsView, key: '2', label: isFa ? 'پیام‌ها' : 'Msg Board' },
            { id: 'files' as BbsView, key: '3', label: isFa ? 'XMODEM' : 'XMODEM' },
            { id: 'game' as BbsView, key: '4', label: isFa ? 'بازی ماه' : 'Lunar Game' },
            { id: 'sysop' as BbsView, key: '5', label: isFa ? 'SysOp' : 'Page SysOp' },
            { id: 'ansi' as BbsView, key: '6', label: isFa ? 'گالری ANSI' : 'ANSI Art' },
            { id: 'lobby' as BbsView, key: '7', label: isFa ? 'چت #LOBBY' : '#LOBBY Chat' },
            { id: 'menu' as BbsView, key: 'M', label: isFa ? 'اصلی' : 'Main Menu' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                pulseTx();
                if (btn.id === 'sysop') {
                  playPcSpeakerBell(isMuted);
                  setView('sysop');
                } else {
                  setView(btn.id);
                }
              }}
              className={`min-h-[38px] px-2 py-1 text-left border cursor-pointer text-[10.5px] sm:text-[11px] ${
                view === btn.id
                  ? 'bg-[#39FF88]/25 border-[#39FF88] text-white font-bold'
                  : 'bg-[#041B17] border-[#39FF88]/40 text-[#39FF88] hover:bg-[#39FF88]/15'
              }`}
            >
              [{btn.key}] {btn.label}
            </button>
          ))}
        </div>

        {/* Active Module */}
        <div className="p-3 border border-[#39FF88]/50 bg-[#010C0A] space-y-2.5">
          {view === 'menu' && (
            <div className="space-y-1.5">
              <div className="text-[#00E5FF] font-bold">╔═ NODE #1 STATUS ═══════════════════════════╗</div>
              <p className="text-[#B8FFD4] text-[11.5px]">
                {isFa
                  ? 'جدید در نسخه کلکسیونی: گالری هنری ۱۶رنگ ANSI [6] و اتاق چت زنده #LOBBY [7] با ربات‌های دهه ۸۰!'
                  : 'Select [1]–[7] above or type commands at CMD>. Try [6] ANSI Art Gallery or [7] #LOBBY Live Chat!'}
              </p>
              <div className="text-[10.5px] text-[#FACC15]">
                Callers: 2/4 · Door Game High Score: {bestScore} pts · Carrier: 2400 bps
              </div>
            </div>
          )}

          {view === 'bulletins' && (
            <div className="space-y-2">
              <div className="text-[#00E5FF] font-bold">[1] 1985 TECH BULLETINS</div>
              {[
                { t: isFa ? '۱. انتشار ویندوز ۱.۰ (نوامبر ۱۹۸۵)' : '1. Microsoft Ships Windows 1.0', b: isFa ? 'پنجره‌های کاشی‌چین بدون هم‌پوشانی روی MS-DOS با ۲۵۶KB رم!' : 'Tiled non-overlapping windows over MS-DOS! Spec: 8088 + 256KB RAM.' },
                { t: isFa ? '۲. بحث داغ ۶۴۰KB رم' : '2. Is 640KB Enough Forever?', b: isFa ? 'کاربران مطمئن‌اند هیچ برنامه‌ای به بیش از ۱ مگابایت نیاز ندارد!' : 'Callers agree no desktop program will ever exceed 1 MB of RAM.' },
                { t: isFa ? '۳. راهنمای مودم ۲۴۰۰ باد' : '3. 2400-Baud Etiquette', b: isFa ? 'قبل از شماره‌گیری، انتظار مکالمه را خاموش کنید!' : 'Use *70 to disable call waiting before downloading via XMODEM!' },
              ].map((b) => (
                <div key={b.t} className="p-2 border border-[#39FF88]/30 bg-[#041915]">
                  <div className="font-bold text-[#00E5FF]">{b.t}</div>
                  <p className="text-[11px] text-[#B8FFD4] mt-0.5">{b.b}</p>
                </div>
              ))}
            </div>
          )}

          {view === 'board' && (
            <div className="space-y-2.5">
              <div className="text-[#00E5FF] font-bold">[2] PUBLIC MESSAGE BOARD ({posts.length})</div>
              <form onSubmit={handleSubmitPost} className="p-2 border border-[#00E5FF]/40 bg-black/50 space-y-1.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <input type="text" value={postAuthor} onChange={(e) => setPostAuthor(e.target.value)} placeholder="Handle" className="px-2 py-1 bg-black border border-[#39FF88]/50 text-[#39FF88] text-[11px]" />
                  <input type="text" value={postSubject} onChange={(e) => setPostSubject(e.target.value)} placeholder={isFa ? 'موضوع...' : 'Subject...'} className="px-2 py-1 bg-black border border-[#39FF88]/50 text-[#39FF88] text-[11px]" />
                </div>
                <textarea rows={2} value={postBody} onChange={(e) => setPostBody(e.target.value)} placeholder={isFa ? 'متن پیام...' : 'Write message...'} className="w-full px-2 py-1 bg-black border border-[#39FF88]/50 text-[#39FF88] text-[11px]" />
                <button type="submit" className="min-h-[36px] px-3 bg-[#39FF88]/20 border border-[#39FF88] text-white font-bold cursor-pointer">
                  [{isFa ? 'ثبت پیام' : 'Post Message'}]
                </button>
              </form>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {posts.map((p) => (
                  <div key={p.id} className="p-2 border border-[#39FF88]/25 bg-[#041814]">
                    <div className="flex justify-between text-[10px] text-[#00E5FF]">
                      <span className="font-bold">{p.author}</span><span>{p.date}</span>
                    </div>
                    <div className="font-bold text-white text-[11px]">{p.subject}</div>
                    <p className="text-[11px] text-[#B8FFD4]">{p.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'files' && (
            <div className="space-y-2">
              <div className="text-[#00E5FF] font-bold">[3] XMODEM LIBRARY (240 CPS)</div>
              {BBS_FILES.map((file) => (
                <div key={file.id} className="flex items-center justify-between gap-2 p-1.5 border border-[#39FF88]/30 bg-[#041814] flex-wrap">
                  <span><strong className="text-white">{file.name}</strong> <span className="text-[10px] text-[#00E5FF]">({file.size})</span></span>
                  <button type="button" onClick={() => startXmodem(file)} className="min-h-[34px] px-2 border border-[#00E5FF] text-[#00E5FF] hover:bg-[#00E5FF]/20 cursor-pointer text-[10.5px]">[XMODEM GET]</button>
                </div>
              ))}
              {transferring && (
                <div className="p-2 border border-[#FACC15] bg-[#1A1604] text-[#FACC15] text-[11px]">
                  Packet {String(transferring.packet).padStart(2, '0')}/{String(transferring.total).padStart(2, '0')} · CRC-16 OK · 240 CPS...
                </div>
              )}
              {activeFile && !transferring && (
                <pre className="m-0 p-2 border border-[#39FF88] bg-black text-[10.5px] text-[#39FF88] overflow-x-auto whitespace-pre">{activeFile.content}</pre>
              )}
            </div>
          )}

          {view === 'game' && (
            <div className="space-y-2">
              <div className="flex justify-between text-[#00E5FF] font-bold">
                <span>[4] ASCII LUNAR LANDER</span>
                <span className="text-[#FACC15]">BEST: {bestScore}</span>
              </div>
              <div className="p-2 bg-black border border-[#39FF88]/40 text-[11px]">
                ALT: {lander.alt}m | VEL: {lander.vel}m/s (safe ≤ 8) | FUEL: {lander.fuel} | TURN: {lander.turn}/4
              </div>
              {lander.status === 'playing' ? (
                <div className="flex flex-wrap gap-1.5">
                  {[0, 5, 10].map((burn) => (
                    <button key={burn} type="button" onClick={() => applyBurn(burn)} className="min-h-[38px] px-3 border border-[#39FF88] bg-[#39FF88]/15 hover:bg-[#39FF88]/30 text-white font-bold cursor-pointer">
                      [BURN {burn}]
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className={`p-2 border font-bold ${lander.status === 'landed' ? 'border-[#39FF88] text-[#39FF88]' : 'border-[#F87171] text-[#F87171]'}`}>
                    {lander.status === 'landed' ? 'TOUCHDOWN! Safe landing confirmed!' : 'IMPACT! Too fast on landing.'}
                  </div>
                  <button type="button" onClick={() => setLander({ alt: 100, vel: 18, fuel: 25, turn: 1, status: 'playing' })} className="min-h-[36px] px-3 border border-[#00E5FF] text-[#00E5FF] cursor-pointer">[PLAY AGAIN]</button>
                </div>
              )}
            </div>
          )}

          {view === 'ansi' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[#00E5FF] font-bold">[6] ANSI ART GALLERY (CGA/EGA 16-COLOR)</span>
                <span className="text-[10.5px] text-[#FACC15]">{ansiIdx + 1}/{ANSI_GALLERY.length}</span>
              </div>
              <div className="border-2 border-[#00E5FF]/60 overflow-x-auto bg-black">
                <div className="px-2 py-1 text-[10.5px] text-white bg-[#1E293B] font-bold">
                  {currentArt.title}
                </div>
                <div className="p-2 min-w-[300px]">
                  {currentArt.rows.map((row, i) => (
                    <div key={i} className="whitespace-pre text-[10px] sm:text-[11px] leading-[1.2] px-1" style={{ backgroundColor: row.bg, color: row.fg }}>
                      {row.text}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setAnsiIdx((i) => (i - 1 + ANSI_GALLERY.length) % ANSI_GALLERY.length)} className="min-h-[36px] px-3 border border-[#39FF88] text-[#39FF88] cursor-pointer">[&lt; PREV ART]</button>
                <button type="button" onClick={() => setAnsiIdx((i) => (i + 1) % ANSI_GALLERY.length)} className="min-h-[36px] px-3 border border-[#39FF88] text-[#39FF88] cursor-pointer">[NEXT ART &gt;]</button>
              </div>
            </div>
          )}

          {view === 'lobby' && (
            <div className="space-y-2">
              <div className="text-[#00E5FF] font-bold">[7] LIVE #LOBBY CHAT ROOM</div>
              <div className="p-2 bg-black border border-[#39FF88]/40 max-h-44 overflow-y-auto space-y-1 text-[11px]">
                {lobbyMsgs.map((m) => (
                  <div key={m.id}>
                    <span className="font-bold" style={{ color: m.color }}>{m.nick}:</span>{' '}
                    <span className="text-white">{m.text}</span>
                  </div>
                ))}
              </div>
              <form onSubmit={handleLobbySend} className="flex gap-1.5">
                <input type="text" value={lobbyInput} onChange={(e) => setLobbyInput(e.target.value)} placeholder={isFa ? 'پیام در چت دهه ۸۰...' : 'Say hi to @SysOp_Dave...'} className="flex-1 min-w-0 px-2 py-1 bg-black border border-[#00E5FF]/60 text-[#39FF88] text-[11.5px]" />
                <button type="submit" className="min-h-[36px] px-3 border border-[#00E5FF] text-[#00E5FF] cursor-pointer text-[11px]">[SEND]</button>
              </form>
            </div>
          )}

          {view === 'sysop' && (
            <div className="p-2 border border-[#00E5FF]/50 bg-[#041C1A]">
              <div className="text-[#FACC15] font-bold">*BEEP* *BEEP* — @SysOp_Dave ONLINE</div>
              <p className="text-[11.5px] text-[#B8FFD4] mt-1">
                {isFa ? '«خوش اومدی! وقتی فایل دانلود می‌کنی نذار کسی گوشی تلفن رو برداره!»' : '"Please don\'t pick up the kitchen phone while downloading via XMODEM!"'}
              </p>
            </div>
          )}
        </div>

        {/* CMD> Input */}
        <form onSubmit={(e) => { e.preventDefault(); runCommand(cmdText); }} className="flex items-center gap-2 p-1.5 border border-[#00E5FF]/55 bg-black">
          <span className="text-[#00E5FF] font-bold shrink-0">CMD&gt;</span>
          <input type="text" value={cmdText} onChange={(e) => setCmdText(e.target.value)} placeholder="1..7, WHO, ANSI, LOBBY, CLS, WWW" className="flex-1 min-w-0 bg-transparent text-[#39FF88] focus:outline-none text-[11.5px]" />
          <button type="submit" className="min-h-[34px] px-2 border border-[#39FF88]/60 text-[#39FF88] cursor-pointer text-[10.5px]">[ENTER]</button>
        </form>
        {termLog.length > 0 && (
          <div className="text-[10px] text-[#00E5FF]/85 px-1 space-y-0.5">
            {termLog.map((l, i) => <div key={i}>&gt; {l}</div>)}
          </div>
        )}
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 2. CERN 1993 — 5 SUB-PAGES, LINEMODE & NEXTCUBE SERVER EXHIBIT            */
/* ========================================================================= */

const CERN_VISITED_KEY = 'win_sim_cern_visited_v1';

const CERN_SUBPAGES = [
  { path: 'http://info.cern.ch', slug: 'root', label: 'Project Home' },
  { path: 'http://info.cern.ch/hypermedia', slug: 'hypermedia', label: 'HyperText' },
  { path: 'http://info.cern.ch/technical', slug: 'technical', label: 'Technical' },
  { path: 'http://info.cern.ch/history', slug: 'history', label: 'History' },
  { path: 'http://info.cern.ch/people', slug: 'people', label: 'People' },
] as const;

const HTML_ANATOMY_TOKENS = [
  { tag: '<TITLE>', en: 'Sets the browser window title bar caption.', fa: 'عنوان بالای پنجره مرورگر را مشخص می‌کند.' },
  { tag: '<H1>', en: 'First-level heading rendered in bold serif.', fa: 'تیتر اصلی سند با فونت کلاسیک و ضخیم.' },
  { tag: '<A HREF="...">', en: 'The revolutionary hyperlink connecting documents worldwide.', fa: 'انقلاب ابرمتن: پیوند مستقیم میان اسناد سراسر دنیا.' },
  { tag: '<DL> / <DT>', en: 'Definition lists used for early web menus before CSS existed.', fa: 'فهرست‌های تعریفی برای ساخت منو قبل از اختراع CSS.' },
  { tag: 'HTTP/0.9 GET', en: 'Single-line request returning raw HTML with zero headers.', fa: 'درخواست تک‌خطی بدون هدر که فقط HTML خام برمی‌گرداند.' },
];

export const Cern1993Site: React.FC<ClassicSiteRenderProps> = ({ url, lang, navigate }) => {
  const isFa = lang === 'fa';
  const [viewMode, setViewMode] = useState<'mosaic' | 'linemode' | 'nextcube'>('mosaic');
  const [selectedToken, setSelectedToken] = useState(0);
  const [visited, setVisited] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CERN_VISITED_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (Array.isArray(p)) return p;
      }
    } catch {
      /* ignore */
    }
    return ['http://info.cern.ch'];
  });

  const lower = url.toLowerCase();
  const activeSlug = lower.includes('/hypermedia')
    ? 'hypermedia'
    : lower.includes('/technical')
      ? 'technical'
      : lower.includes('/history')
        ? 'history'
        : lower.includes('/people')
          ? 'people'
          : 'root';

  useEffect(() => {
    const clean = url.replace(/\/$/, '').toLowerCase();
    setVisited((prev) => {
      if (prev.includes(clean)) return prev;
      const next = [...prev, clean];
      try {
        localStorage.setItem(CERN_VISITED_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, [url]);

  const linkColor = (targetUrl: string) =>
    visited.includes(targetUrl.replace(/\/$/, '').toLowerCase()) ? '#551A8B' : '#0000EE';

  const CernLink: React.FC<{ to: string; num?: number; children: React.ReactNode }> = ({
    to,
    num,
    children,
  }) => (
    <button
      type="button"
      onClick={() => {
        setViewMode((m) => (m === 'nextcube' ? 'mosaic' : m));
        navigate(to);
      }}
      className="cursor-pointer bg-transparent border-0 p-0 text-left font-inherit"
      style={{
        color: viewMode === 'linemode' ? '#000' : linkColor(to),
        textDecoration: viewMode === 'linemode' ? 'none' : 'underline',
      }}
    >
      {children}
      {viewMode === 'linemode' && num !== undefined && <span className="font-bold">[{num}]</span>}
    </button>
  );

  return (
    <div
      className="min-h-full w-full p-4 sm:p-7 select-text overflow-x-hidden"
      style={{
        background: viewMode === 'linemode' ? '#E5E5DC' : '#FFFFFF',
        color: '#000000',
        fontFamily: viewMode === 'linemode' ? '"Courier New", Consolas, monospace' : '"Times New Roman", Georgia, serif',
      }}
    >
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Curator Ribbon */}
        <div
          className="flex flex-wrap items-center gap-1.5 pb-2 border-b-2 border-[#808080] text-[10.5px]"
          style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}
        >
          {(
            [
              { id: 'mosaic' as const, label: '1993 Mosaic' },
              { id: 'linemode' as const, label: '1991 LineMode' },
              { id: 'nextcube' as const, label: isFa ? 'موزه NeXTcube' : 'NeXTcube Exhibit' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`min-h-[34px] px-2.5 py-1 border cursor-pointer ${
                viewMode === m.id
                  ? 'bg-[#000080] text-white border-[#000080] font-bold'
                  : 'bg-[#E5E5E5] border-[#808080] text-black hover:bg-[#D4D4D4]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {viewMode === 'nextcube' ? (
          <div className="space-y-4" style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}>
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 border-2 border-[#808080] bg-[#F5F5F0]">
              <NeXTcubeServerSvg size={112} />
              <div className="space-y-1.5 text-[12px]">
                <div className="text-sm font-bold text-[#000080]">
                  CERN NeXTcube — World&apos;s First Web Server (1990)
                </div>
                <p className="text-[#222] leading-relaxed">
                  {isFa
                    ? 'کل وب جهانی روی همین کامپیوتر سیاه ۲۵ مگاهرتزی متولد شد. تیم برنرز-لی روی آن با ماژیک قرمز نوشت: «این دستگاه یک سرور است، خاموشش نکنید!»'
                    : 'The entire World Wide Web started on this single 25 MHz black workstation with Tim Berners-Lee’s iconic handwritten red warning sticker.'}
                </p>
              </div>
            </div>

            <div className="p-3 border border-[#808080] bg-[#FFFFF5] space-y-2 text-[11.5px]">
              <div className="font-bold text-black">
                {isFa ? 'کالبدشکافی نخستین صفحه HTML (کلیک کنید):' : 'Anatomy of the First Web Page (Tap a Tag):'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {HTML_ANATOMY_TOKENS.map((tk, idx) => (
                  <button
                    key={tk.tag}
                    type="button"
                    onClick={() => setSelectedToken(idx)}
                    className={`min-h-[34px] px-2.5 py-1 font-mono text-[11px] border cursor-pointer ${
                      selectedToken === idx
                        ? 'bg-[#000080] text-white border-[#000080] font-bold'
                        : 'bg-white border-[#7F9DB9] text-[#003399]'
                    }`}
                  >
                    {tk.tag}
                  </button>
                ))}
              </div>
              <div className="p-2.5 bg-white border border-[#999] text-[#111]">
                <span className="font-mono font-bold text-[#990000]">{HTML_ANATOMY_TOKENS[selectedToken].tag}</span>{' '}
                — {isFa ? HTML_ANATOMY_TOKENS[selectedToken].fa : HTML_ANATOMY_TOKENS[selectedToken].en}
              </div>
            </div>
          </div>
        ) : (
          <>
            {activeSlug === 'root' && (
              <div className="space-y-3 text-[15px] leading-relaxed">
                <h1 className={viewMode === 'linemode' ? 'text-xl font-bold uppercase' : 'text-3xl font-bold'}>
                  World Wide Web
                </h1>
                <p>
                  The WorldWideWeb (W3) is a wide-area{' '}
                  <CernLink to="http://info.cern.ch/hypermedia" num={1}>hypermedia</CernLink>{' '}
                  information retrieval initiative aiming to give universal access to a large universe of documents.
                </p>
                <dl className="space-y-2 pl-2">
                  <dt><CernLink to="http://info.cern.ch/hypermedia" num={2}>What is HyperText?</CernLink></dt>
                  <dd className="pl-6">How documents link together without linear scrolling.</dd>
                  <dt><CernLink to="http://info.cern.ch/technical" num={3}>Technical Details</CernLink></dt>
                  <dd className="pl-6">HTTP/0.9, the original 18 HTML tags, and URL anatomy.</dd>
                  <dt><CernLink to="http://info.cern.ch/history" num={4}>History to Date (1989–1993)</CernLink></dt>
                  <dd className="pl-6">Timeline &amp; the famous NeXTcube server sticker.</dd>
                  <dt><CernLink to="http://info.cern.ch/people" num={5}>People at CERN</CernLink></dt>
                  <dd className="pl-6">Tim Berners-Lee, Robert Cailliau, and early W3 pioneers.</dd>
                </dl>
              </div>
            )}

            {activeSlug === 'hypermedia' && (
              <div className="space-y-3 text-[15px]">
                <h1 className="text-2xl font-bold">What is HyperText?</h1>
                <p>
                  Hypertext lets readers jump across ideas immediately. Notice how already-visited links like{' '}
                  <CernLink to="http://info.cern.ch" num={1}>Project Home</CernLink> turn purple in Mosaic!
                </p>
              </div>
            )}

            {activeSlug === 'technical' && (
              <div className="space-y-3 text-[14.5px]">
                <h1 className="text-2xl font-bold">Technical Details (HTTP/0.9)</h1>
                <pre className="p-2.5 border border-[#808080] bg-[#F5F5F5] text-[12px] overflow-x-auto">
                  {`> GET /hypermedia HTTP/0.9\n< <H1>What is HyperText?</H1> ...`}
                </pre>
                <p>Early HTML 1.0 had only <strong>18 tags</strong> — zero images, zero tables, zero JavaScript!</p>
              </div>
            )}

            {activeSlug === 'history' && (
              <div className="space-y-3 text-[15px]">
                <h1 className="text-2xl font-bold">History to Date (1989–1993)</h1>
                <div className="flex flex-col sm:flex-row items-center gap-4 p-3 border-2 border-[#333] bg-[#FFFCEB]">
                  <NeXTcubeServerSvg size={82} />
                  <ul className="list-disc pl-5 space-y-1 text-[13.5px]">
                    <li><strong>Mar 1989:</strong> Tim Berners-Lee writes the W3 Proposal.</li>
                    <li><strong>Dec 1990:</strong> First HTTP server boots on NeXTcube.</li>
                    <li><strong>Apr 1993:</strong> CERN releases WWW into public domain!</li>
                  </ul>
                </div>
              </div>
            )}

            {activeSlug === 'people' && (
              <div className="space-y-3 text-[15px]">
                <h1 className="text-2xl font-bold">People at CERN</h1>
                <ul className="list-disc pl-6 space-y-1">
                  <li><strong>Tim Berners-Lee:</strong> Invented HTTP, HTML &amp; first browser.</li>
                  <li><strong>Robert Cailliau:</strong> Co-authored the revised 1990 W3 proposal.</li>
                  <li><strong>Nicola Pellow:</strong> Wrote the portable 1991 LineMode browser.</li>
                </ul>
                <p>
                  Jump ahead: <CernLink to="http://www.yahoo.com" num={1}>Yahoo! 1998</CernLink> ·{' '}
                  <CernLink to="http://www.geocities.com/SiliconValley/98" num={2}>GeoCities 1999</CernLink>
                </p>
              </div>
            )}
          </>
        )}

        <div className="pt-3 border-t border-[#999] flex flex-wrap gap-3 text-[12px]">
          {CERN_SUBPAGES.map((p, i) => (
            <CernLink key={p.slug} to={p.path} num={i + 1}>{p.label}</CernLink>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 3. YAHOO! 1998 — STOCK TICKER, PIXEL ICON STRIP, DENSE DIRECTORY & POLL   */
/* ========================================================================= */

const YAHOO_POLL_KEY = 'win_sim_yahoo98_poll_v1';

interface YahooCategory {
  slug: string;
  name: string;
  subs: string[];
  hasNew?: boolean;
  links: Array<{ title: string; url: string; note: string }>;
}

const YAHOO_CATEGORIES: YahooCategory[] = [
  { slug: 'arts', name: 'Arts & Humanities', subs: ['Photography', 'Literature', 'History'], links: [{ title: 'GeoCities Art Corner', url: 'http://www.geocities.com/SiliconValley/98', note: '90s pixel art & personal pages' }] },
  { slug: 'business', name: 'Business & Economy', subs: ['Companies', 'Investing', 'Classifieds'], links: [{ title: 'Download.com Shareware', url: 'http://www.download.com', note: 'Software trials & utilities' }] },
  { slug: 'computers', name: 'Computers & Internet', subs: ['Internet', 'WWW', 'Software', 'Operating Systems'], hasNew: true, links: [{ title: 'CERN WorldWideWeb', url: 'http://info.cern.ch', note: 'Where the web began' }, { title: 'CompuServe 1985 BBS', url: 'bbs://compuserve.1985', note: '2400 baud archive' }, { title: 'Google Search Beta', url: 'http://www.google.com', note: 'New Stanford search engine' }] },
  { slug: 'education', name: 'Education', subs: ['Universities', 'Libraries', 'K-12'], links: [{ title: 'CERN Technical Guide', url: 'http://info.cern.ch/technical', note: 'Original HTML specs' }] },
  { slug: 'entertainment', name: 'Entertainment', subs: ['MP3 Audio', 'Movies', 'Cool Links', 'Humor'], hasNew: true, links: [{ title: 'Winamp & MP3 Hub', url: 'http://www.download.com', note: 'Play MP3s on Windows 98!' }] },
  { slug: 'government', name: 'Government', subs: ['Agencies', 'Law', 'Politics'], links: [{ title: 'Y2K Readiness Notes', url: 'http://info.cern.ch/history', note: 'Computing history' }] },
  { slug: 'health', name: 'Health', subs: ['Medicine', 'Fitness', 'Ergonomics'], links: [{ title: 'CRT Posture Guide', url: 'http://info.cern.ch', note: 'Desk reference' }] },
  { slug: 'news', name: 'News & Media', subs: ['Current Events', 'Magazines', 'TV'], links: [{ title: 'MSN Hotmail Free E-mail', url: 'http://www.hotmail.com', note: '2 MB free webmail' }] },
  { slug: 'recreation', name: 'Recreation & Sports', subs: ['Games', 'Travel', 'Outdoors'], links: [{ title: '1985 Lunar Lander', url: 'bbs://compuserve.1985', note: 'Retro BBS door game' }] },
  { slug: 'reference', name: 'Reference', subs: ['Libraries', 'Dictionaries', 'Phone Numbers'], links: [{ title: 'The Book of Mozilla', url: 'about:mozilla', note: 'Hidden browser verse' }] },
  { slug: 'regional', name: 'Regional', subs: ['Countries', 'Regions', 'U.S. States'], links: [{ title: 'SiliconValley/98', url: 'http://www.geocities.com/SiliconValley/98', note: 'GeoCities community' }] },
  { slug: 'science', name: 'Science', subs: ['Physics', 'Space', 'Biology'], links: [{ title: 'CERN Physics Lab', url: 'http://info.cern.ch', note: 'Tim Berners-Lee lab' }] },
  { slug: 'social', name: 'Social Science', subs: ['Economics', 'Psychology', 'Sociology'], links: [{ title: 'Early Net Pioneers', url: 'http://info.cern.ch/people', note: 'People who built WWW' }] },
  { slug: 'society', name: 'Society & Culture', subs: ['People', 'Cyberculture', 'Environment'], links: [{ title: 'GeoCities Guestbook', url: 'http://www.geocities.com/SiliconValley/98', note: 'Sign the 1999 wall' }] },
];

const POLL_OPTIONS = ['14.4k', '28.8k', '33.6k', '56k V.90', 'ISDN / T1'] as const;

export const Yahoo1998Site: React.FC<ClassicSiteRenderProps> = ({
  url,
  query: propQuery,
  lang,
  navigate,
  triggerPopupTest,
}) => {
  const isFa = lang === 'fa';
  const [searchBox, setSearchBox] = useState(propQuery ?? '');
  const [votes, setVotes] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(YAHOO_POLL_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      /* ignore */
    }
    return { '14.4k': 84, '28.8k': 210, '33.6k': 345, '56k V.90': 1120, 'ISDN / T1': 198 };
  });
  const [hasVoted, setHasVoted] = useState(false);

  const lower = url.toLowerCase();
  const catMatch = /\/cat\/([a-z0-9-]+)/i.exec(lower);
  const activeCategory = catMatch ? YAHOO_CATEGORIES.find((c) => c.slug === catMatch[1].toLowerCase()) : undefined;
  const isSearchPage = lower.includes('/search') || Boolean(propQuery);
  const activeQuery = (propQuery ?? searchBox).trim();

  const searchResults = useMemo(() => {
    const q = activeQuery.toLowerCase();
    if (!q) return { cats: YAHOO_CATEGORIES.slice(0, 4), sites: CLASSIC_SITES_CATALOG };
    return {
      cats: YAHOO_CATEGORIES.filter((c) => c.name.toLowerCase().includes(q) || c.subs.some((s) => s.toLowerCase().includes(q))),
      sites: CLASSIC_SITES_CATALOG.filter((s) => s.title.toLowerCase().includes(q) || s.descriptionEn.toLowerCase().includes(q) || s.keywords.some((k) => k.toLowerCase().includes(q))),
    };
  }, [activeQuery]);

  const totalVotes = Object.values(votes).reduce((a, b) => a + b, 0);

  const handleVote = (opt: string) => {
    const next = { ...votes, [opt]: (votes[opt] ?? 0) + 1 };
    setVotes(next);
    setHasVoted(true);
    try {
      localStorage.setItem(YAHOO_POLL_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="min-h-full w-full bg-white text-black p-2 sm:p-3 select-text overflow-x-hidden" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
      <div className="max-w-3xl mx-auto space-y-2.5">
        {/* Top Yahoo! Logo + Square Pixel Icon Portal Strip */}
        <div className="flex flex-col items-center gap-1.5 border-b-2 border-[#660099] pb-2">
          <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
            {[
              { label: 'Mail', url: 'http://www.hotmail.com', icon: <PixelMailSvg size={18} /> },
              { label: 'GeoCities', url: 'http://www.geocities.com/SiliconValley/98', icon: <PixelFolderSvg size={16} /> },
              { label: 'Downloads', url: 'http://www.download.com', icon: <PixelDownloadArrowSvg size={16} /> },
            ].map((item) => (
              <button key={item.label} type="button" onClick={() => navigate(item.url)} className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-[#CCC] bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[10px] font-bold text-[#0000CC] underline cursor-pointer">
                {item.icon}<span>{item.label}</span>
              </button>
            ))}

            <button type="button" onClick={() => navigate('http://www.yahoo.com')} className="bg-transparent border-0 cursor-pointer">
              <span className="inline-block px-3 py-0.5 text-2xl sm:text-3xl font-black tracking-tight text-[#CC0000] border-2 border-[#CC0000] bg-[#FFFFF5]" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>
                YAHOO!
              </span>
            </button>

            {[
              { label: 'Google Beta', url: 'http://www.google.com', icon: <PixelGlobeSvg size={16} /> },
              { label: 'CERN', url: 'http://info.cern.ch', icon: <PixelGlobeSvg size={16} /> },
              { label: '1985 BBS', url: 'bbs://compuserve.1985', icon: <PixelFolderSvg size={16} /> },
            ].map((item) => (
              <button key={item.label} type="button" onClick={() => navigate(item.url)} className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-[#CCC] bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[10px] font-bold text-[#0000CC] underline cursor-pointer">
                {item.icon}<span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Classic 468x60 Animated Banner Ad (Tests IE6 Pop-Up Blocker!) */}
        <button
          type="button"
          onClick={() => triggerPopupTest('Pentium II 350MHz Promo')}
          className="w-full max-w-[468px] mx-auto block border-2 border-[#000080] cursor-pointer overflow-hidden bg-gradient-to-r from-[#000066] via-[#660099] to-[#AA0000] text-white py-1.5 px-3 text-center"
        >
          <span className="text-[10.5px] sm:text-[11.5px] font-black tracking-wide animate-pulse">
            CONGRATULATIONS! WIN A PENTIUM II 350MHz + 15&quot; CRT! CLICK HERE!
          </span>
        </button>

        {/* Live 1998 Stock Ticker */}
        <div className="flex items-center justify-between gap-2 px-2 py-1 bg-[#FFFFE6] border border-[#CCCC66] text-[10px] font-mono overflow-x-auto scrollbar-none whitespace-nowrap">
          <span className="font-bold text-[#660000] shrink-0">NOV 1998 QUOTES:</span>
          <span className="text-[#006600]">MSFT 138.69 ▲</span>
          <span className="text-[#006600]">AAPL 39.50 ▲</span>
          <span className="text-[#006600]">YHOO 212.00 ▲</span>
          <span className="text-[#006600]">INTC 118.25 ▲</span>
          <span className="text-[#990000] font-bold">Y2K: 412 Days Left!</span>
        </div>

        {/* Search Box */}
        <form onSubmit={(e) => { e.preventDefault(); if (searchBox.trim()) navigate(`http://www.yahoo.com/search?q=${encodeURIComponent(searchBox.trim())}`, searchBox.trim()); }} className="flex items-center justify-center gap-1.5 flex-wrap">
          <input type="text" value={searchBox} onChange={(e) => setSearchBox(e.target.value)} placeholder={isFa ? 'جستجو در یاهو! ۱۹۹۸...' : 'Search Yahoo! 1998 (cern, winamp, mail)...'} className="w-full sm:w-72 min-h-[34px] px-2 border-2 border-[#666] bg-white text-[12px]" />
          <button type="submit" className="min-h-[34px] px-4 bg-[#E5E5E5] hover:bg-[#D4D4D4] border-2 border-t-white border-l-white border-r-[#555] border-b-[#555] font-bold text-[11.5px] cursor-pointer">
            Search
          </button>
        </form>

        {/* Category Drill-Down */}
        {activeCategory && (
          <div className="p-2.5 border border-[#808080] bg-[#FAFAFA] space-y-2 text-[11.5px]">
            <div className="font-bold">
              <button type="button" onClick={() => navigate('http://www.yahoo.com')} className="text-[#0000CC] underline cursor-pointer bg-transparent border-0 p-0">Top</button> &gt; {activeCategory.name}
            </div>
            <ul className="list-disc pl-5 space-y-1">
              {activeCategory.links.map((l) => (
                <li key={l.title}>
                  <button type="button" onClick={() => navigate(l.url)} className="font-bold text-[#0000CC] underline cursor-pointer bg-transparent border-0 p-0">{l.title}</button> — {l.note}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Search Results */}
        {!activeCategory && isSearchPage && (
          <div className="p-2.5 border border-[#808080] bg-[#FFFFF8] space-y-2 text-[11.5px]">
            <div className="flex justify-between font-bold border-b border-[#CCC] pb-1">
              <span>Results for &ldquo;{activeQuery || 'all'}&rdquo;</span>
              <button type="button" onClick={() => navigate('http://www.yahoo.com')} className="text-[#0000CC] underline cursor-pointer bg-transparent border-0 p-0 text-[11px]">Directory Home</button>
            </div>
            <ul className="list-disc pl-5 space-y-1">
              {searchResults.sites.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => navigate(s.url)} className="font-bold text-[#0000CC] underline cursor-pointer bg-transparent border-0 p-0">{s.title}</button> — {isFa ? s.descriptionFa : s.descriptionEn}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Dense 14-Category Directory Table */}
        {!activeCategory && !isSearchPage && (
          <div className="grid grid-cols-1 min-[520px]:grid-cols-2 border border-[#999999] divide-y min-[520px]:divide-y-0">
            {YAHOO_CATEGORIES.map((cat) => (
              <div key={cat.slug} className="px-2.5 py-1.5 text-[11px] leading-snug border-b border-[#E5E5E5] min-[520px]:odd:border-r min-[520px]:odd:border-[#E5E5E5]">
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => navigate(`http://www.yahoo.com/cat/${cat.slug}`)} className="font-bold text-[#0000CC] underline cursor-pointer bg-transparent border-0 p-0 text-[12px]">
                    {cat.name}
                  </button>
                  {cat.hasNew && <PixelBlinkingNewSvg />}
                </div>
                <div className="text-[10px] text-[#333] pl-1">{cat.subs.join(', ')}...</div>
              </div>
            ))}
          </div>
        )}

        {/* Poll + Breaking News */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[10.5px]">
          <div className="p-2 border border-[#6699CC] bg-[#F0F6FC] space-y-1.5">
            <div className="font-bold text-[#003366]">{isFa ? 'نظرسنجی سرعت مودم ۱۹۹۸' : '1998 Poll: Modem Speed'}</div>
            {POLL_OPTIONS.map((opt) => {
              const count = votes[opt] ?? 0;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              return (
                <button key={opt} type="button" onClick={() => handleVote(opt)} className="w-full text-left cursor-pointer bg-transparent border-0 p-0">
                  <div className="flex justify-between text-[10px]">
                    <span className="font-semibold text-[#0000CC] underline">{opt}</span>
                    <span>{pct}% ({count})</span>
                  </div>
                  <div className="h-2 bg-white border border-[#99B]"><div className="h-full bg-[#CC0000]" style={{ width: `${pct}%` }} /></div>
                </button>
              );
            })}
            <div className="text-[9.5px] text-[#555]">{hasVoted ? (isFa ? 'رأی ثبت شد!' : 'Vote saved!') : `Votes: ${totalVotes}`}</div>
          </div>

          <div className="p-2 border-2 border-[#CCCC00] bg-[#FFFFE0] space-y-1">
            <div className="font-bold text-[#990000]">In the News (Nov 1998)</div>
            <ul className="list-disc pl-4 space-y-1 leading-snug">
              <li>Windows 98 USB Plug-and-Play hits stores!</li>
              <li>Y2K Countdown: <strong>412 days left</strong> — update BIOS!</li>
              <li><button type="button" onClick={() => navigate('http://www.google.com')} className="text-[#0000CC] underline cursor-pointer bg-transparent border-0 p-0">Google Search Beta</button> launches <PixelBlinkingNewSvg /></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 4. GEOCITIES 1999 — 2-COL FRAMESET, 3-TRACK MIDI, SPARKLES & GUESTBOOK    */
/* ========================================================================= */

const GEO_HITS_KEY = 'win_sim_geocities_hits_v1';
const GEO_GUESTBOOK_KEY = 'win_sim_geocities_guestbook_v1';

interface GuestbookEntry {
  id: string;
  name: string;
  mood: string;
  date: string;
  message: string;
}

const DEFAULT_GUESTBOOK: GuestbookEntry[] = [
  { id: 'gb-1', name: 'CyberKid99', mood: 'Rad', date: '08/14/1999', message: 'Cool site dude! Sign my guestbook too!!' },
  { id: 'gb-2', name: 'WebMaster_Ali', mood: 'Cool', date: '08/19/1999', message: 'Found you on the WebRing! Awesome MIDI jukebox!' },
  { id: 'gb-3', name: 'PixelPrincess', mood: 'Nostalgic', date: '09/02/1999', message: 'Best viewed in 800x600 indeed!' },
  { id: 'gb-4', name: 'Win98_Fan', mood: 'Webmaster', date: '09/15/1999', message: 'Y2K compliant 100%!!' },
];

const WEBRING_URLS = ['bbs://compuserve.1985', 'http://info.cern.ch', 'http://www.yahoo.com', 'http://www.google.com', 'http://www.hotmail.com', 'http://www.download.com'];

type GeoBgMode = 'stars' | 'grid' | 'marble' | 'matrix';
type GeoSection = 'home' | 'rig' | 'guestbook';

export const GeoCities1999Site: React.FC<ClassicSiteRenderProps> = ({
  lang,
  isMuted,
  navigate,
  triggerPopupTest,
  userProfile,
}) => {
  const isFa = lang === 'fa';
  const [bgMode, setBgMode] = useState<GeoBgMode>('stars');
  const [section, setSection] = useState<GeoSection>('home');
  const [cursorMagic, setCursorMagic] = useState(false);
  const [sparkles, setSparkles] = useState<Array<{ id: number; x: number; y: number; color: string }>>([]);
  const [hits, setHits] = useState<number>(19991);
  const [midiPlaying, setMidiPlaying] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);
  const midiRef = useRef<ReturnType<typeof createGeoCitiesMidiPlayer> | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [entries, setEntries] = useState<GuestbookEntry[]>(() => {
    try {
      const raw = localStorage.getItem(GEO_GUESTBOOK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
    return DEFAULT_GUESTBOOK;
  });
  const [gbName, setGbName] = useState(userProfile?.displayName || 'Surfer_99');
  const [gbMood, setGbMood] = useState('Cool');
  const [gbMsg, setGbMsg] = useState('');

  useEffect(() => {
    try {
      const prev = Number(localStorage.getItem(GEO_HITS_KEY)) || 19990;
      const next = prev + 1;
      localStorage.setItem(GEO_HITS_KEY, String(next));
      setHits(next);
    } catch {
      setHits(19991);
    }
  }, []);

  useEffect(() => {
    const player = createGeoCitiesMidiPlayer();
    midiRef.current = player;
    return () => {
      player.stop();
      midiRef.current = null;
    };
  }, []);

  useEffect(() => {
    midiRef.current?.setMuted(isMuted);
  }, [isMuted]);

  const toggleMidi = () => {
    const player = midiRef.current;
    if (!player) return;
    if (midiPlaying) {
      player.stop();
      setMidiPlaying(false);
    } else {
      player.setMuted(isMuted);
      player.setTrack(trackIdx);
      player.start();
      setMidiPlaying(true);
    }
  };

  const selectTrack = (idx: number) => {
    setTrackIdx(idx);
    midiRef.current?.setTrack(idx);
  };

  const handleSparkleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cursorMagic || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const colors = ['#FFFF00', '#00FFFF', '#FF00FF', '#FFFFFF'];
    const id = Date.now() + Math.random();
    setSparkles((prev) => [...prev.slice(-14), { id, x, y, color: colors[Math.floor(Math.random() * colors.length)] }]);
    window.setTimeout(() => {
      setSparkles((prev) => prev.filter((s) => s.id !== id));
    }, 520);
  };

  const handleSignGuestbook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gbMsg.trim()) return;
    const item: GuestbookEntry = {
      id: `gb-${Date.now()}`,
      name: (gbName.trim() || 'Surfer_99').slice(0, 24),
      mood: gbMood,
      date: '10/22/1999',
      message: gbMsg.trim().slice(0, 220),
    };
    const next = [item, ...entries];
    setEntries(next);
    try {
      localStorage.setItem(GEO_GUESTBOOK_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setGbMsg('');
  };

  const bgStyle: React.CSSProperties =
    bgMode === 'grid'
      ? { backgroundColor: '#0A001A', backgroundImage: 'linear-gradient(rgba(255,0,204,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,255,0.3) 1px, transparent 1px)', backgroundSize: '26px 26px' }
      : bgMode === 'marble'
        ? { backgroundColor: '#2B3A4A', backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.2), transparent 45%), radial-gradient(circle at 80% 70%, rgba(148,163,184,0.25), transparent 50%)' }
        : bgMode === 'matrix'
          ? { backgroundColor: '#020F04', backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,255,65,0.09) 0px, rgba(0,255,65,0.09) 2px, transparent 2px, transparent 18px), repeating-linear-gradient(0deg, rgba(0,255,65,0.06) 0px, rgba(0,255,65,0.06) 1px, transparent 1px, transparent 12px)' }
          : { backgroundColor: '#000028', backgroundImage: 'radial-gradient(1.5px 1.5px at 20% 30%, #FFF 95%, transparent), radial-gradient(1px 1px at 70% 60%, #7DD3FC 95%, transparent), radial-gradient(1.5px 1.5px at 45% 80%, #FDE047 95%, transparent)', backgroundSize: '85px 85px' };

  return (
    <div
      ref={stageRef}
      onPointerMove={handleSparkleMove}
      className="relative min-h-full w-full p-2.5 sm:p-4 text-[#00FFCC] select-text overflow-x-hidden"
      style={{ ...bgStyle, fontFamily: '"Comic Sans MS", "Trebuchet MS", Arial, sans-serif' }}
    >
      <style>{`
        @keyframes geo-marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
        .geo-marquee-track { animation: geo-marquee 13s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .geo-marquee-track { animation: none !important; transform: none !important; } }
      `}</style>

      {/* In-page Sparkle Cursor Trail */}
      {cursorMagic && sparkles.map((s) => (
        <span
          key={s.id}
          aria-hidden="true"
          className="pointer-events-none absolute z-50 text-[12px] font-bold"
          style={{ left: s.x, top: s.y, color: s.color, transform: 'translate(-50%, -50%)' }}
        >
          *
        </span>
      ))}

      <div className="max-w-3xl mx-auto grid grid-cols-1 min-[560px]:grid-cols-12 gap-2.5">
        {/* Classic Left Frameset Navigation Column */}
        <aside className="min-[560px]:col-span-4 border-2 border-[#00FFFF] bg-black/75 p-2 space-y-2 text-[10.5px] font-sans">
          <div className="text-center font-black text-[#FFFF00] border-b border-[#00FFFF]/50 pb-1">
            SiliconValley/98
          </div>
          <div className="flex min-[560px]:flex-col gap-1 flex-wrap">
            {[
              { id: 'home' as GeoSection, label: 'Home' },
              { id: 'rig' as GeoSection, label: 'My 1999 PC Rig' },
              { id: 'guestbook' as GeoSection, label: `Guestbook (${entries.length})` },
            ].map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setSection(nav.id)}
                className={`min-h-[34px] px-2 text-left border cursor-pointer font-bold ${
                  section === nav.id ? 'bg-[#FF00FF] text-white border-white' : 'bg-[#000055] text-[#FFFF00] border-[#00FFFF]/60'
                }`}
              >
                » {nav.label}
              </button>
            ))}
          </div>

          {/* 3-Track 8-Bit MIDI Jukebox */}
          <div className="p-2 bg-[#141428] border-2 border-[#C0C0C0] space-y-1.5">
            <div className="text-[10px] font-bold text-[#7DD3FC]">MIDI Jukebox (3 Tracks)</div>
            <div className="space-y-1">
              {GEOCITIES_MIDI_TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTrack(t.id)}
                  className={`w-full text-left px-1.5 py-0.5 text-[9.5px] font-mono border cursor-pointer truncate ${
                    trackIdx === t.id ? 'bg-[#22C55E] text-black border-white font-bold' : 'bg-black text-[#00FFCC] border-[#555]'
                  }`}
                >
                  {trackIdx === t.id && midiPlaying ? '▸ ' : ''}{t.file}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggleMidi}
              className={`w-full min-h-[34px] text-[10.5px] font-bold border border-white cursor-pointer ${
                midiPlaying ? 'bg-[#DC2626] text-white' : 'bg-[#16A34A] text-white'
              }`}
            >
              {midiPlaying ? 'Stop ■' : 'Play MIDI'}
            </button>
          </div>

          {/* 4 Wallpapers + Sparkle Cursor Toggle */}
          <div className="space-y-1">
            <div className="text-[9.5px] text-[#00FFCC] font-bold">Page BG:</div>
            <div className="grid grid-cols-2 gap-1">
              {(['stars', 'grid', 'marble', 'matrix'] as GeoBgMode[]).map((opt) => (
                <button key={opt} type="button" onClick={() => setBgMode(opt)} className={`py-0.5 text-[9.5px] border cursor-pointer uppercase ${bgMode === opt ? 'bg-[#FFFF00] text-black font-bold border-white' : 'bg-black text-white border-[#666]'}`}>
                  {opt}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCursorMagic((v) => !v)}
              className={`w-full py-1 text-[9.5px] font-bold border cursor-pointer ${
                cursorMagic ? 'bg-[#FF00AA] text-white border-[#FFFF00]' : 'bg-black text-[#FFFF00] border-[#FFFF00]/60'
              }`}
            >
              * Cursor Magic: {cursorMagic ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* 6 Authentic 88x31 Micro-Badges */}
          <div className="grid grid-cols-2 gap-1 text-[8px] font-mono font-bold text-center">
            {[
              { t: 'NOTEPAD', bg: '#333', fg: '#FFF' },
              { t: 'NETSCAPE!', bg: '#0055AA', fg: '#FFF' },
              { t: 'IE 5.0', bg: '#003388', fg: '#FACC15' },
              { t: 'Y2K OK!', bg: '#006633', fg: '#CCFFCC' },
              { t: '800x600', bg: '#660066', fg: '#FFF' },
              { t: 'MIDI ON', bg: '#882200', fg: '#FFF' },
            ].map((b) => (
              <span key={b.t} className="px-1 py-0.5 border border-white/80" style={{ background: b.bg, color: b.fg }}>{b.t}</span>
            ))}
          </div>
        </aside>

        {/* Classic Right Main Content Frame */}
        <main className="min-[560px]:col-span-8 space-y-2.5 text-center">
          <div className="overflow-hidden border-2 border-[#FF00FF] bg-[#000080] py-1">
            <div className="geo-marquee-track whitespace-nowrap text-[#FFFF00] font-bold text-xs">
              *** WELCOME TO MY CYBER HOMEPAGE!! BEST VIEWED IN 800×600 WITH IE5 OR NETSCAPE 4 ***
            </div>
          </div>
          <div className="h-1 bg-gradient-to-r from-[#FF0000] via-[#FFFF00] via-[#00FF00] via-[#00FFFF] to-[#FF00FF]" />

          <div className="flex flex-wrap items-center justify-center gap-3 py-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#FFFF00] text-black border-2 border-black font-black text-[11px] animate-pulse">
              <PixelUnderConstructionSvg size={22} />
              <span>UNDER CONSTRUCTION</span>
            </div>
            <div className="px-2.5 py-1 bg-black border-2 border-[#808080]">
              <div className="text-[8.5px] text-[#00FFCC] font-sans">VISITOR #</div>
              <div className="font-mono text-sm tracking-[0.2em] text-[#FF3333] font-black">{String(hits).padStart(7, '0')}</div>
            </div>
          </div>

          {section === 'rig' && (
            <div className="p-3 bg-black/80 border-2 border-[#00FF00] text-left font-mono text-[11px] space-y-1">
              <div className="text-[#FFFF00] font-bold text-center border-b border-[#00FF00]/40 pb-1">MY 1999 DREAM PC RIG</div>
              <div>• CPU : Intel Pentium II @ 400 MHz</div>
              <div>• RAM : 64 MB PC100 SDRAM</div>
              <div>• GPU : 3dfx Voodoo2 (12 MB 3D!)</div>
              <div>• HDD : 8.4 GB IDE UltraDMA</div>
              <div>• MODEM: USRobotics 56k V.90</div>
              <div>• OS  : Windows 98 Second Edition</div>
            </div>
          )}

          {section === 'home' && (
            <div className="p-3 bg-black/75 border-2 border-[#00FFFF] space-y-2.5">
              <h1 className="text-lg sm:text-xl font-black text-[#FFFF00] drop-shadow-[2px_2px_0_#FF00AA]">
                ~* Welcome to Cyber&apos;s 1999 Page *~
              </h1>
              <p className="text-[11.5px] text-[#B8FFD4] font-sans leading-relaxed">
                {isFa
                  ? 'خوش آمدید به سال ۱۹۹۹! این صفحه با Notepad ساخته شده؛ موسیقی MIDI را از ستون چپ پخش کنید یا افکت ستاره‌ای ماوس را روشن کنید!'
                  : 'Welcome to 1999! Hand-coded in Notepad — crank up the 3-track MIDI Jukebox, toggle Cursor Magic, or sign my guestbook!'}
              </p>
              <button
                type="button"
                onClick={() => triggerPopupTest('GeoCities Free Cursors')}
                className="min-h-[38px] px-4 py-1.5 bg-gradient-to-r from-[#FF0080] to-[#FF6600] border-2 border-[#FFFF00] text-[#FFFF00] font-black text-[11px] cursor-pointer animate-pulse"
              >
                * FREE RAINBOW CURSORS! CLICK HERE! *
              </button>
            </div>
          )}

          {/* Guestbook (always visible in guestbook tab or compactly on home) */}
          <div className="p-2.5 bg-black/80 border-2 border-[#FF00FF] text-left space-y-2 font-sans">
            <div className="text-xs font-black text-[#FFFF00] text-center">
              {isFa ? 'دفتر یادگاری ۱۹۹۹ (Guestbook)' : 'Sign My 1999 Guestbook!'}
            </div>
            <form onSubmit={handleSignGuestbook} className="space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                <input type="text" value={gbName} onChange={(e) => setGbName(e.target.value)} placeholder="Name" className="w-32 px-2 py-1 bg-[#0A0A20] border border-[#00FFFF] text-white text-[11px]" />
                {['Cool', 'Rad', 'Webmaster', 'Nostalgic'].map((m) => (
                  <button key={m} type="button" onClick={() => setGbMood(m)} className={`px-2 py-0.5 text-[9.5px] border cursor-pointer ${gbMood === m ? 'bg-[#FF00FF] text-white border-white font-bold' : 'bg-[#111] text-[#00FFCC] border-[#00FFCC]/40'}`}>{m}</button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input type="text" value={gbMsg} onChange={(e) => setGbMsg(e.target.value)} placeholder={isFa ? 'پیام یادگاری...' : 'Leave a rad 90s message...'} className="flex-1 min-w-0 px-2 py-1 bg-[#0A0A20] border border-[#00FFFF] text-white text-[11px]" />
                <button type="submit" className="min-h-[34px] px-3 bg-[#00CCCC] text-black font-black text-[10.5px] border border-white cursor-pointer shrink-0">Sign!</button>
              </div>
            </form>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {entries.map((entry) => (
                <div key={entry.id} className="p-1.5 bg-[#0F172A]/95 border border-[#FF00FF]/45 flex items-start gap-2 text-[10.5px]">
                  <RetroMoodAvatarSvg mood={entry.mood} />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2 text-[#FFFF00] font-bold">
                      <span>{entry.name} [{entry.mood}]</span>
                      <span className="text-[9.5px] text-slate-300">{entry.date}</span>
                    </div>
                    <p className="text-white">{entry.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 90s WebRing */}
          <div className="p-2 bg-[#000066] border-2 border-[#FFFF00] font-sans">
            <div className="text-[10.5px] font-bold text-[#FFFF00] mb-1">◎ Classic Web Museum Ring ◎</div>
            <div className="flex flex-wrap justify-center gap-1.5 text-[10.5px]">
              <button type="button" onClick={() => navigate('http://www.yahoo.com')} className="min-h-[34px] px-2.5 bg-[#C0C0C0] text-black font-bold border-2 border-t-white border-l-white border-r-[#444] border-b-[#444] cursor-pointer">&lt;&lt; Prev</button>
              <button type="button" onClick={() => navigate(WEBRING_URLS[Math.floor(Math.random() * WEBRING_URLS.length)])} className="min-h-[34px] px-2.5 bg-[#FFFF00] text-black font-bold border-2 border-black cursor-pointer">Random</button>
              <button type="button" onClick={() => navigate('http://www.google.com')} className="min-h-[34px] px-2.5 bg-[#C0C0C0] text-black font-bold border-2 border-t-white border-l-white border-r-[#444] border-b-[#444] cursor-pointer">Next &gt;&gt;</button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
