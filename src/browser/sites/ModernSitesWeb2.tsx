import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EraAvatarSvg } from '../../data/eraAvatars';
import { emitOsNotification } from '../../system/EraNotificationToast';
import type { ModernSiteRenderProps } from '../modernBrowserTypes';
import { createYt2009SynthPlayer, playPokePop } from '../retroBrowserAudio';
import {
  FailWhaleSvg,
  RetroCharacterAvatar,
  Twitter2011BirdSvg,
  WikipediaPuzzleGlobeSvg,
  YouTube2009LogoSvg,
  YtStarSvg,
} from './ModernWeb2Art';

/* ========================================================================= */
/* 1. YOUTUBE (2009) — REAL 60FPS CANVAS HYPERCAM 2 PLAYER & 5-STAR RATING   */
/* ========================================================================= */

const YT_KEY = 'win_sim_yt09_v1';

const YT_VIDEOS = [
  {
    id: 'winxp2009',
    title: 'How to Get Windows 7 Aero on Windows XP FREE!! (2009)',
    author: 'xX_WinMaster2009_Xx',
    views: '1,482,910',
    durationSec: 45,
    desc: 'Hey guys!! Using Unregistered HyperCam 2 + Notepad to show u the best Windows 7 theme for XP!! plz rate 5 stars and subscribe :)',
  },
  {
    id: 'win98remix',
    title: 'Windows XP & 98 Startup Sounds REMIX [HQ]',
    author: 'DJ_Chime98',
    views: '842,104',
    durationSec: 40,
    desc: 'Original synth tribute remixing the classic startup vibes from 95, 98 SE, XP, and Vista!',
  },
  {
    id: 'evo1985',
    title: 'Windows Evolution 1985–2009 Tribute (Movie Maker)',
    author: 'RetroMuseumOfficial',
    views: '2,104,551',
    durationSec: 48,
    desc: 'Made in Windows Movie Maker with classic blue title cards celebrating 24 years of Windows.',
  },
] as const;

interface YtComment {
  id: string;
  author: string;
  age: string;
  text: string;
}

const DEFAULT_YT_COMMENTS: YtComment[] = [
  { id: 'yc-1', author: 'NostalgiaKid_01', age: '2 hours ago', text: "WHO'S WATCHING THIS IN 2026??" },
  { id: 'yc-2', author: 'HyperCam_Fan', age: '1 day ago', text: 'Unregistered HyperCam 2 + Notepad typing = pure childhood.' },
  { id: 'yc-3', author: 'XP_Forever', age: '3 days ago', text: 'Rate 5 stars if you miss the yellow stars instead of thumbs up!' },
  { id: 'yc-4', author: 'AeroGlass09', age: '1 week ago', text: 'plz subscribe back i subbed u!!' },
  { id: 'yc-5', author: 'VistaDefender', age: '2 weeks ago', text: 'That 2009 synth trance loop unlocked buried core memories.' },
];

export const YouTube2009Site: React.FC<ModernSiteRenderProps> = ({
  url,
  lang,
  isMuted,
  navigate,
  userProfile,
}) => {
  const isFa = lang === 'fa';
  const vMatch = /[?&]v=([a-z0-9]+)/i.exec(url);
  const activeId = vMatch?.[1] && YT_VIDEOS.some((v) => v.id === vMatch[1]) ? vMatch[1] : 'winxp2009';
  const activeVid = YT_VIDEOS.find((v) => v.id === activeId) ?? YT_VIDEOS[0];

  const [playing, setPlaying] = useState(false);
  const [sec, setSec] = useState(0);
  const [volume, setVolume] = useState(0.55);
  const [hq, setHq] = useState(false);
  const [annotations, setAnnotations] = useState(true);
  const [subscribed, setSubscribed] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [hoverStar, setHoverStar] = useState(0);
  const [userRating, setUserRating] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(YT_KEY) || '{}');
      return Number(saved.rating) || 0;
    } catch {
      return 0;
    }
  });
  const [comments, setComments] = useState<YtComment[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(YT_KEY) || '{}');
      if (Array.isArray(saved.comments) && saved.comments.length > 0) return saved.comments;
    } catch {
      /* ignore */
    }
    return DEFAULT_YT_COMMENTS;
  });
  const [commentInput, setCommentInput] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const synthRef = useRef<ReturnType<typeof createYt2009SynthPlayer> | null>(null);
  const secRef = useRef(0);

  useEffect(() => {
    const p = createYt2009SynthPlayer();
    synthRef.current = p;
    return () => {
      p.stop();
      synthRef.current = null;
    };
  }, []);

  useEffect(() => {
    synthRef.current?.setMuted(isMuted);
    synthRef.current?.setVolume(volume);
  }, [isMuted, volume]);

  useEffect(() => {
    if (playing) {
      synthRef.current?.start();
    } else {
      synthRef.current?.stop();
    }
  }, [playing]);

  // Reset player on video switch
  useEffect(() => {
    setSec(0);
    secRef.current = 0;
    setPlaying(false);
  }, [activeId]);

  // 60fps Procedural Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let frame = 0;
    let lastTs = performance.now();

    const draw = (ts: number) => {
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      frame += 1;

      if (playing) {
        secRef.current = (secRef.current + dt) % activeVid.durationSec;
        if (frame % 10 === 0) setSec(Math.floor(secRef.current));
      }

      const W = 480;
      const H = 300;
      const t = secRef.current;

      if (activeId === 'winxp2009') {
        // Classic XP Bliss backdrop + Notepad typing tutorial
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#2563EB');
        sky.addColorStop(0.55, '#93C5FD');
        sky.addColorStop(0.56, '#65A30D');
        sky.addColorStop(1, '#3F6212');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Notepad window
        ctx.fillStyle = '#ECE9D8';
        ctx.fillRect(46, 48, 388, 210);
        ctx.fillStyle = '#0054E3';
        ctx.fillRect(46, 48, 388, 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px Tahoma, Arial, sans-serif';
        ctx.fillText('Untitled - Notepad', 54, 63);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(50, 74, 380, 180);

        const script =
          'Hey guys today I will show u\nhow to get Win7 Aero Glass on XP!\n\n1. Open Personalize in ChronoDock\n2. Switch era to Windows 7\n3. Enjoy translucent glass :)\n\nplz rate 5 stars & subscribe!!';
        const visibleCount = playing
          ? Math.min(script.length, Math.floor(t * 14) + 12)
          : Math.min(script.length, 62);
        const lines = script.slice(0, visibleCount).split('\n');
        ctx.fillStyle = '#111827';
        ctx.font = '13px "Courier New", monospace';
        lines.forEach((ln, idx) => ctx.fillText(ln, 60, 98 + idx * 18));
        if (Math.floor(frame / 18) % 2 === 0) {
          ctx.fillRect(60 + (lines[lines.length - 1]?.length ?? 0) * 7.8, 86 + (lines.length - 1) * 18, 2, 14);
        }

        // Iconic Unregistered HyperCam 2 white watermark
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillRect(0, 0, 152, 18);
        ctx.fillStyle = '#000000';
        ctx.font = '11px Arial, sans-serif';
        ctx.fillText('Unregistered HyperCam 2', 4, 13);
      } else if (activeId === 'win98remix') {
        // Windows Media Player 2009 Visualizer
        ctx.fillStyle = '#061126';
        ctx.fillRect(0, 0, W, H);
        const bars = 24;
        for (let i = 0; i < bars; i++) {
          const amp = playing
            ? 28 + Math.abs(Math.sin(ts * 0.004 + i * 0.45)) * 165
            : 22 + (i % 5) * 14;
          const grad = ctx.createLinearGradient(0, H - amp, 0, H);
          grad.addColorStop(0, '#FACC15');
          grad.addColorStop(0.5, '#38BDF8');
          grad.addColorStop(1, '#1D4ED8');
          ctx.fillStyle = grad;
          ctx.fillRect(16 + i * 19, H - 30 - amp, 14, amp);
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 18px Tahoma, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WINDOWS CHIMES REMIX [HQ]', W / 2, 46);
        ctx.textAlign = 'left';
      } else {
        // Windows Movie Maker classic blue title card
        const slideIdx = Math.floor(t / 6) % 6;
        const slides = [
          'In 1985... It all began.',
          'Windows 1.0 — Tiled Desktop',
          'Windows 95 — The Start Menu Era',
          'Windows XP — Bliss & Luna Blue',
          'Windows Vista — Aero Glass Arrives',
          'Windows 7 — The Peak Classic (2009)',
        ];
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#002C7A');
        g.addColorStop(1, '#0056B3');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 21px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(slides[slideIdx], W / 2, H / 2 - 4);
        ctx.font = '12px Arial, sans-serif';
        ctx.fillStyle = '#BAE6FD';
        ctx.fillText('Windows Movie Maker · Museum Tribute', W / 2, H / 2 + 24);
        ctx.textAlign = 'left';
      }

      // Subtle 360p grain if not HQ
      if (!hq) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
      }

      // Classic 2009 Annotation bubble
      if (annotations) {
        ctx.fillStyle = 'rgba(255, 250, 200, 0.9)';
        ctx.strokeStyle = '#CA8A04';
        ctx.lineWidth = 1.5;
        ctx.fillRect(W - 165, 24, 152, 34);
        ctx.strokeRect(W - 165, 24, 152, 34);
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 10.5px Arial, sans-serif';
        ctx.fillText('PLZ RATE 5 STARS!! *', W - 155, 45);
      }

      // Big translucent Play overlay when paused
      if (!playing) {
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#CC0000';
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(W / 2 - 9, H / 2 - 14);
        ctx.lineTo(W / 2 + 15, H / 2);
        ctx.lineTo(W / 2 - 9, H / 2 + 14);
        ctx.closePath();
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [activeId, activeVid.durationSec, annotations, hq, playing]);

  const handleRate = (star: number) => {
    setUserRating(star);
    try {
      localStorage.setItem(YT_KEY, JSON.stringify({ rating: star, comments }));
    } catch {
      /* ignore */
    }
    if (star === 5) {
      emitOsNotification({
        title: isFa ? 'امتیاز ۵ ستاره در YouTube 2009!' : 'YouTube 2009 — 5 Stars!',
        body: isFa
          ? 'دمت گرم! xX_WinMaster2009_Xx از امتیاز ۵ ستاره تو تشکر کرد!'
          : 'xX_WinMaster2009_Xx says: thx for the 5 stars & sub!!',
        appName: 'YouTube 2009',
        iconKind: 'youtube',
      });
    }
  };

  const postComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    const item: YtComment = {
      id: `yc-${Date.now()}`,
      author: userProfile?.displayName || 'Guest2009',
      age: 'Just now',
      text: commentInput.trim(),
    };
    const next = [item, ...comments];
    setComments(next);
    setCommentInput('');
    try {
      localStorage.setItem(YT_KEY, JSON.stringify({ rating: userRating, comments: next }));
    } catch {
      /* ignore */
    }
  };

  const pct = Math.min(100, (sec / activeVid.durationSec) * 100);
  const filteredRelated = YT_VIDEOS.filter((v) =>
    searchText.trim() ? v.title.toLowerCase().includes(searchText.toLowerCase()) : true,
  );

  return (
    <div className="min-h-full w-full bg-white text-[#111] p-2.5 sm:p-4 select-text overflow-x-hidden" style={{ fontFamily: 'Arial, Tahoma, sans-serif' }}>
      <div className="max-w-4xl mx-auto space-y-3">
        {/* Classic 2009 Header */}
        <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#CCCCCC] pb-2">
          <button type="button" onClick={() => navigate('https://www.youtube.com/watch?v=winxp2009')} className="bg-transparent border-0 p-0 cursor-pointer">
            <YouTube2009LogoSvg />
          </button>
          <div className="flex items-center gap-1.5 flex-1 max-w-sm">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search 2009 videos..."
              className="flex-1 min-w-0 px-2 py-1 border border-[#999] text-[12px]"
            />
            <button type="button" className="px-3 py-1 bg-[#E5E5E5] border border-[#999] font-bold text-[11px] cursor-pointer">
              Search
            </button>
          </div>
        </div>

        <h1 className="text-base sm:text-lg font-bold text-black leading-tight">{activeVid.title}</h1>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Player + Ratings + Comments */}
          <div className="md:col-span-8 space-y-3">
            <div className="border border-[#666] bg-black overflow-hidden">
              <canvas
                ref={canvasRef}
                width={480}
                height={300}
                onClick={() => setPlaying((p) => !p)}
                className="w-full h-auto block cursor-pointer"
              />
              {/* Flash-Era Transport Bar */}
              <div className="bg-gradient-to-b from-[#404040] to-[#1F1F1F] text-white px-2 py-1.5 flex items-center gap-2 text-[10.5px]">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="px-2 py-0.5 bg-[#333] hover:bg-[#555] border border-[#777] font-bold cursor-pointer shrink-0"
                >
                  {playing ? '||' : 'Play'}
                </button>
                <div
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    const p = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
                    secRef.current = p * activeVid.durationSec;
                    setSec(Math.floor(secRef.current));
                  }}
                  className="relative flex-1 h-2.5 bg-[#555] border border-black cursor-pointer"
                >
                  <div className="absolute inset-y-0 left-0 bg-[#999]" style={{ width: `${Math.min(100, pct + 18)}%` }} />
                  <div className="absolute inset-y-0 left-0 bg-[#CC0000]" style={{ width: `${pct}%` }} />
                </div>
                <span className="font-mono shrink-0 text-[10px]">
                  0:{String(sec).padStart(2, '0')} / 0:{activeVid.durationSec}
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="Volume"
                  className="w-12 hidden sm:block"
                />
                <button
                  type="button"
                  onClick={() => setHq((v) => !v)}
                  className={`px-1.5 py-0.5 border font-bold text-[9.5px] cursor-pointer shrink-0 ${
                    hq ? 'bg-[#CC0000] border-[#FCA5A5] text-white' : 'bg-[#333] border-[#666] text-[#DDD]'
                  }`}
                >
                  {hq ? 'HQ 480p' : '360p'}
                </button>
                <button
                  type="button"
                  onClick={() => setAnnotations((a) => !a)}
                  className={`px-1.5 py-0.5 border text-[9.5px] cursor-pointer shrink-0 ${
                    annotations ? 'bg-[#FACC15] text-black border-black font-bold' : 'bg-[#333] border-[#666]'
                  }`}
                >
                  ANN
                </button>
              </div>
            </div>

            {/* 5-Star Rating Box */}
            <div className="p-2.5 bg-[#F4F4F4] border border-[#CCC] flex items-center justify-between gap-2 flex-wrap text-[11px]">
              <div className="flex items-center gap-1">
                <span className="font-bold mr-1">{isFa ? 'امتیاز بده:' : 'Rate:'}</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHoverStar(n)}
                    onMouseLeave={() => setHoverStar(0)}
                    onClick={() => handleRate(n)}
                    className="bg-transparent border-0 p-0.5 cursor-pointer"
                    aria-label={`Rate ${n} stars`}
                  >
                    <YtStarSvg filled={n <= (hoverStar || userRating || 4)} size={18} />
                  </button>
                ))}
                <span className="ml-2 text-[#555]">
                  {userRating > 0 ? `You rated ${userRating}/5` : '4.9 avg (12,482 ratings)'}
                </span>
              </div>
              <span className="font-bold text-[#333]">{activeVid.views} views</span>
            </div>

            {/* Comments */}
            <div className="space-y-2 border border-[#CCC] p-2.5 bg-white">
              <div className="text-xs font-bold border-b border-[#DDD] pb-1">
                Text Comments ({comments.length})
              </div>
              <form onSubmit={postComment} className="flex gap-1.5">
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Write a 2009 comment..."
                  className="flex-1 min-w-0 px-2 py-1 border border-[#999] text-[11.5px]"
                />
                <button type="submit" className="px-3 py-1 bg-[#E5E5E5] border border-[#777] font-bold text-[11px] cursor-pointer">
                  Post
                </button>
              </form>
              <div className="space-y-2 max-h-48 overflow-y-auto pt-1">
                {comments.map((c) => (
                  <div key={c.id} className="text-[11px] border-b border-[#EEE] pb-1.5">
                    <span className="font-bold text-[#0033CC]">{c.author}</span>{' '}
                    <span className="text-[10px] text-[#777]">({c.age})</span>
                    <div className="mt-0.5 text-[#222]">{c.text}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Uploader + Related Videos */}
          <div className="md:col-span-4 space-y-2.5">
            <div className="p-2.5 border border-[#CCC] bg-[#EEEEEE] space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#0033CC] truncate">{activeVid.author}</span>
                <button
                  type="button"
                  onClick={() => setSubscribed((s) => !s)}
                  className={`px-2.5 py-0.5 border font-bold text-[10.5px] cursor-pointer ${
                    subscribed
                      ? 'bg-[#666] text-white border-[#333]'
                      : 'bg-gradient-to-b from-[#FFE066] to-[#E6B800] text-black border-[#A67C00]'
                  }`}
                >
                  {subscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              </div>
              <div className="text-[10px] text-[#555]">
                Subscribers: {subscribed ? '42,109' : '42,108'}
              </div>
              <p className="text-[10.5px] text-[#222] leading-snug">{activeVid.desc}</p>
            </div>

            <div className="border border-[#CCC] bg-white">
              <div className="px-2 py-1 bg-[#E5E5E5] border-b border-[#CCC] text-[11px] font-bold">
                Related Videos
              </div>
              <div className="divide-y divide-[#EEE]">
                {filteredRelated.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => navigate(`https://www.youtube.com/watch?v=${v.id}`)}
                    className={`w-full p-2 text-left flex flex-col gap-0.5 cursor-pointer hover:bg-[#F5F9FF] ${
                      v.id === activeId ? 'bg-[#EBF3FF]' : 'bg-white'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-[#0033CC] underline leading-snug">
                      {v.title}
                    </span>
                    <span className="text-[9.5px] text-[#666]">
                      {v.author} · {v.views} views
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 2. FACEBOOK (2009) — CLASSIC #3B5998 WALL, FRIEND REQUESTS & LIVE POKE    */
/* ========================================================================= */

const FB_KEY = 'win_sim_fb09_v1';

interface FbPost {
  id: string;
  author: string;
  avatar: 'rover' | 'clippy' | 'bill' | 'tom' | 'user';
  time: string;
  text: string;
  likes: number;
  liked?: boolean;
  comments: Array<{ author: string; text: string }>;
}

const DEFAULT_FB_POSTS: FbPost[] = [
  { id: 'fbp-1', author: 'Rover', avatar: 'rover', time: '2 mins ago via Windows XP', text: 'Found 0 files matching your search again... still wagging my tail though!', likes: 14, comments: [{ author: 'Clippy', text: 'It looks like you are trying to search!' }] },
  { id: 'fbp-2', author: 'BillG', avatar: 'bill', time: '18 mins ago via Windows 7', text: 'Aero Glass on Windows 7 runs super smoothly today. Great job team!', likes: 48, comments: [] },
  { id: 'fbp-3', author: 'Clippy', avatar: 'clippy', time: '1 hour ago', text: 'Did anyone else hear they might replace me? Asking for a paperclip friend.', likes: 31, comments: [] },
  { id: 'fbp-4', author: 'Tom', avatar: 'tom', time: '3 hours ago via MySpace', text: 'Wait... why is everyone moving over here?! I am still your first friend!', likes: 92, comments: [] },
  { id: 'fbp-5', author: 'Winamp_DJ', avatar: 'user', time: 'Yesterday', text: 'Listening to cyber_dreams.mid on repeat while downloading WinRAR day 3,421.', likes: 9, comments: [] },
];

export const Facebook2009Site: React.FC<ModernSiteRenderProps> = ({
  era,
  lang,
  isMuted,
  userProfile,
}) => {
  const isFa = lang === 'fa';
  const [posts, setPosts] = useState<FbPost[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FB_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      /* ignore */
    }
    return DEFAULT_FB_POSTS;
  });
  const [statusInput, setStatusInput] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [pokeStreak, setPokeStreak] = useState(1);
  const [requests, setRequests] = useState([
    { id: 'req-clippy', name: 'Clippy (Office 97)', avatar: 'clippy' as const },
    { id: 'req-rover', name: 'Rover (XP Search)', avatar: 'rover' as const },
  ]);
  const [jewelOpen, setJewelOpen] = useState(false);
  const [jewelLog, setJewelLog] = useState<string[]>(['Rover poked you!']);

  const persistPosts = (next: FbPost[]) => {
    setPosts(next);
    try {
      localStorage.setItem(FB_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const shareStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusInput.trim()) return;
    const item: FbPost = {
      id: `fbp-${Date.now()}`,
      author: userProfile?.displayName || 'Time Traveler',
      avatar: 'user',
      time: 'Just now via Windows Museum',
      text: statusInput.trim(),
      likes: 0,
      comments: [],
    };
    persistPosts([item, ...posts]);
    setStatusInput('');
  };

  const triggerPoke = (friendName: string) => {
    playPokePop(isMuted);
    const nextStreak = pokeStreak + 1;
    setPokeStreak(nextStreak);
    setJewelLog((prev) => [`You poked ${friendName}!`, ...prev.slice(0, 6)]);

    window.setTimeout(() => {
      const msg = `${friendName} poked you back! (Streak: ${nextStreak})`;
      setJewelLog((prev) => [msg, ...prev.slice(0, 6)]);
      emitOsNotification({
        title: isFa ? `تلنگر متقابل از ${friendName}!` : `${friendName} Poked You Back!`,
        body: msg,
        appName: 'Facebook 2009',
        iconKind: 'facebook',
      });
    }, 1500);
  };

  const confirmRequest = (req: (typeof requests)[number]) => {
    setRequests((prev) => prev.filter((r) => r.id !== req.id));
    setJewelLog((prev) => [`You are now friends with ${req.name}`, ...prev.slice(0, 6)]);
    emitOsNotification({
      title: isFa ? 'درخواست دوستی تأیید شد!' : 'New Friend Confirmed!',
      body: `${req.name} is now connected on Facebook 2009.`,
      appName: 'Facebook 2009',
      iconKind: 'facebook',
    });
  };

  return (
    <div className="min-h-full w-full bg-[#F2F4F8] text-[#111] select-text overflow-x-hidden" style={{ fontFamily: '"Lucida Grande", Tahoma, Verdana, Arial, sans-serif' }}>
      {/* Classic #3B5998 Header */}
      <div className="relative h-9 bg-[#3B5998] text-white px-3 flex items-center justify-between gap-2 border-b border-[#1D3C78]">
        <div className="flex items-center gap-3 text-[11px]">
          <span className="text-lg font-black tracking-tight lowercase">facebook</span>
          <span className="hidden sm:inline opacity-90">Home</span>
          <span className="hidden sm:inline opacity-90">Profile</span>
          <span className="hidden sm:inline opacity-90">Friends</span>
        </div>
        <button
          type="button"
          onClick={() => setJewelOpen((v) => !v)}
          className="px-2 py-0.5 bg-[#D91B23] text-white text-[10px] font-bold rounded-sm cursor-pointer"
        >
          Notifications ({jewelLog.length})
        </button>

        {jewelOpen && (
          <div className="absolute right-2 top-9 z-50 w-60 bg-white text-black border border-[#3B5998] shadow-xl p-2 text-[10.5px] space-y-1">
            <div className="font-bold text-[#3B5998] border-b border-[#DDD] pb-0.5">Recent Activity</div>
            {jewelLog.map((n, i) => (
              <div key={i} className="border-b border-[#EEE] pb-1">{n}</div>
            ))}
          </div>
        )}
      </div>

      {/* Dense 3-Column Layout */}
      <div className="max-w-4xl mx-auto p-2.5 grid grid-cols-1 md:grid-cols-12 gap-2.5">
        {/* Left Profile + Friend Requests */}
        <aside className="md:col-span-3 space-y-2.5">
          <div className="bg-white border border-[#D8DFEA] p-2.5 flex items-center gap-2">
            <EraAvatarSvg
              era={era}
              avatarId={userProfile?.eraAvatars?.[era]}
              displayName={userProfile?.displayName || 'Time Traveler'}
              size={38}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#3B5998] truncate">{userProfile?.displayName || 'Time Traveler'}</div>
              <div className="text-[10px] text-[#666]">Windows Museum</div>
            </div>
          </div>

          {requests.length > 0 && (
            <div className="bg-white border border-[#D8DFEA] p-2.5 space-y-2 text-[11px]">
              <div className="font-bold text-[#3B5998] border-b border-[#EEE] pb-1">
                Friend Requests ({requests.length})
              </div>
              {requests.map((req) => (
                <div key={req.id} className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <RetroCharacterAvatar kind={req.avatar} size={24} />
                    <span className="font-bold text-[10.5px] truncate">{req.name}</span>
                  </div>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => confirmRequest(req)} className="px-2 py-0.5 bg-[#5B74A8] text-white border border-[#29447E] text-[10px] font-bold cursor-pointer">Confirm</button>
                    <button type="button" onClick={() => setRequests((p) => p.filter((x) => x.id !== req.id))} className="px-2 py-0.5 bg-[#EEE] border border-[#999] text-[10px] cursor-pointer">Ignore</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Center Wall & Publisher */}
        <main className="md:col-span-6 space-y-2.5">
          <form onSubmit={shareStatus} className="bg-white border border-[#B4BBCD] p-2.5 space-y-2">
            <input
              type="text"
              value={statusInput}
              onChange={(e) => setStatusInput(e.target.value)}
              placeholder="What's on your mind?"
              className="w-full px-2 py-1.5 border border-[#BDC7D8] text-[12px]"
            />
            <div className="flex justify-end">
              <button type="submit" className="px-3 py-1 bg-[#5B74A8] hover:bg-[#4E69A2] text-white border border-[#29447E] text-[11px] font-bold cursor-pointer">
                Share
              </button>
            </div>
          </form>

          {posts.map((post) => (
            <div key={post.id} className="bg-white border border-[#D8DFEA] p-2.5 flex gap-2.5 text-[11.5px]">
              <RetroCharacterAvatar kind={post.avatar} size={36} />
              <div className="min-w-0 flex-1 space-y-1">
                <div>
                  <span className="font-bold text-[#3B5998]">{post.author}</span>{' '}
                  <span className="text-[#111]">{post.text}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-[#777]">
                  <span>{post.time}</span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() =>
                      persistPosts(
                        posts.map((p) =>
                          p.id === post.id
                            ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 }
                            : p,
                        ),
                      )
                    }
                    className="text-[#3B5998] hover:underline font-bold cursor-pointer bg-transparent border-0 p-0"
                  >
                    {post.liked ? 'Unlike' : 'Like'} ({post.likes})
                  </button>
                </div>

                <div className="bg-[#ECEFF5] p-1.5 space-y-1 text-[10.5px]">
                  {post.comments.map((cm, idx) => (
                    <div key={idx}>
                      <strong className="text-[#3B5998]">{cm.author}:</strong> {cm.text}
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const txt = (commentDrafts[post.id] ?? '').trim();
                      if (!txt) return;
                      persistPosts(
                        posts.map((p) =>
                          p.id === post.id
                            ? { ...p, comments: [...p.comments, { author: userProfile?.displayName || 'You', text: txt }] }
                            : p,
                        ),
                      );
                      setCommentDrafts((d) => ({ ...d, [post.id]: '' }));
                    }}
                    className="flex gap-1"
                  >
                    <input
                      type="text"
                      value={commentDrafts[post.id] ?? ''}
                      onChange={(e) => setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))}
                      placeholder="Write a comment..."
                      className="flex-1 min-w-0 px-1.5 py-0.5 bg-white border border-[#BDC7D8] text-[10px]"
                    />
                  </form>
                </div>
              </div>
            </div>
          ))}
        </main>

        {/* Right Legendary Pokes Panel */}
        <aside className="md:col-span-3 space-y-2.5">
          <div className="bg-white border border-[#D8DFEA] p-2.5 space-y-2 text-[11px]">
            <div className="font-bold text-[#3B5998] border-b border-[#EEE] pb-1">
              {isFa ? `تلنگرها (Streak: ${pokeStreak})` : `Pokes (Streak: ${pokeStreak})`}
            </div>
            <div className="text-[10.5px] text-[#333]">Rover poked you!</div>
            <div className="space-y-1">
              {['Rover', 'Clippy', 'BillG', 'Tom'].map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => triggerPoke(name)}
                  className="w-full px-2 py-1 bg-[#ECEFF5] hover:bg-[#3B5998] hover:text-white border border-[#BDC7D8] text-left font-bold text-[10.5px] cursor-pointer flex justify-between"
                >
                  <span>Poke {name}</span>
                  <span>»</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 3. WIKIPEDIA (2010) — 4 ARTICLES, EDIT SANDBOX & VIEW HISTORY             */
/* ========================================================================= */

const WIKI_KEY = 'win_sim_wiki10_v1';

interface WikiArticleDef {
  slug: string;
  title: string;
  lead: string;
  body: string;
  released: string;
  kernel: string;
  citations: string[];
}

const WIKI_ARTICLES: Record<string, WikiArticleDef> = {
  Microsoft_Windows: {
    slug: 'Microsoft_Windows',
    title: 'Microsoft Windows',
    lead: 'Microsoft Windows is a family of graphical operating systems developed and marketed by Microsoft, beginning with Windows 1.0 in November 1985.',
    body: 'Major milestones include Windows 95 introducing the Start menu, Windows XP unifying the NT kernel with Luna styling, and Windows 7 perfecting translucent Aero Glass in 2009.',
    released: 'November 20, 1985',
    kernel: 'MS-DOS → Windows NT',
    citations: ['Microsoft Press History Archive (1985–2009).', 'Windows Museum · Collector\'s Edition Curator Notes.'],
  },
  Windows_95: {
    slug: 'Windows_95',
    title: 'Windows 95',
    lead: 'Windows 95 (codenamed Chicago) revolutionized personal computing in August 1995 by introducing the Start menu, taskbar, and Plug-and-Play.',
    body: 'Later succeeded by Windows 98 SE in 1999, it established the UI grammar still recognized on desktops worldwide.',
    released: 'August 24, 1995',
    kernel: 'Windows 9x (DOS-based)',
    citations: ['Chicago Beta Build 4.00.950 Technical Spec.', 'Microsoft Marketing Archive (1995).'],
  },
  Windows_XP: {
    slug: 'Windows_XP',
    title: 'Windows XP',
    lead: 'Windows XP (codenamed Whistler) paired the stability of the NT kernel with the iconic Bliss wallpaper and colorful Luna visual theme.',
    body: 'It also introduced Rover the Search Companion, Internet Explorer 6, and became one of the longest-beloved operating systems in history.',
    released: 'October 25, 2001',
    kernel: 'Windows NT 5.1',
    citations: ['Charles O’Rear — Bliss Photograph (1996).', 'NT 5.1 RTM Release Bulletin (2001).'],
  },
  Blue_Screen_of_Death: {
    slug: 'Blue_Screen_of_Death',
    title: 'Blue Screen of Death',
    lead: 'The Blue Screen of Death (BSOD) is a stop error screen displayed by Microsoft Windows after a fatal system error.',
    body: 'From classic monospace hex dumps in Windows 9x/XP to the sad-face QR stop screen in Windows 8–11, it remains a cultural icon of computing.',
    released: 'Windows 1.0 (1985)',
    kernel: 'Kernel Stop Handler',
    citations: ['Windows Internals Stop-Code Reference.', 'Museum Crash-Screen Exhibition.'],
  },
};

interface WikiHistoryState {
  overrides: Record<string, string>;
  revisions: Array<{ slug: string; user: string; summary: string; time: string }>;
}

export const Wikipedia2010Site: React.FC<ModernSiteRenderProps> = ({
  url,
  lang,
  navigate,
  userProfile,
}) => {
  const isFa = lang === 'fa';
  const match = /\/wiki\/([^?#]+)/i.exec(url);
  const slug = match?.[1] && WIKI_ARTICLES[match[1]] ? match[1] : 'Microsoft_Windows';
  const base = WIKI_ARTICLES[slug];

  const [tab, setTab] = useState<'article' | 'edit' | 'history'>('article');
  const [citeIdx, setCiteIdx] = useState<number | null>(null);
  const [store, setStore] = useState<WikiHistoryState>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WIKI_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        return {
          overrides: saved.overrides ?? {},
          revisions: Array.isArray(saved.revisions) ? saved.revisions : [],
        };
      }
    } catch {
      /* ignore */
    }
    return { overrides: {}, revisions: [] };
  });

  const currentLead = store.overrides[slug] ?? base.lead;
  const [draft, setDraft] = useState(currentLead);
  const [summary, setSummary] = useState('');

  useEffect(() => {
    setDraft(store.overrides[slug] ?? base.lead);
    setTab('article');
    setCiteIdx(null);
  }, [slug, base.lead, store.overrides]);

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: WikiHistoryState = {
      overrides: { ...store.overrides, [slug]: draft.trim() || base.lead },
      revisions: [
        {
          slug,
          user: userProfile?.displayName || 'MuseumEditor',
          summary: summary.trim() || 'Minor museum edit',
          time: new Date().toLocaleTimeString(),
        },
        ...store.revisions,
      ],
    };
    setStore(next);
    try {
      localStorage.setItem(WIKI_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setSummary('');
    setTab('article');
    emitOsNotification({
      title: isFa ? 'تغییرات ویکی‌پدیا ذخیره شد!' : 'Wikipedia Edit Saved!',
      body: `Updated "${base.title}" in Sandbox History.`,
      appName: 'Wikipedia 2010',
      iconKind: 'wikipedia',
    });
  };

  const revertOriginal = () => {
    const copy = { ...store.overrides };
    delete copy[slug];
    const next = { ...store, overrides: copy };
    setStore(next);
    try {
      localStorage.setItem(WIKI_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const allSlugs = Object.keys(WIKI_ARTICLES);
  const slugRevs = store.revisions.filter((r) => r.slug === slug);

  return (
    <div className="min-h-full w-full bg-[#F6F6F6] text-black select-text overflow-x-hidden flex flex-col sm:flex-row" style={{ fontFamily: 'sans-serif' }}>
      {/* Left Vector Sidebar */}
      <aside className="sm:w-40 shrink-0 bg-[#F6F6F6] p-3 border-b sm:border-b-0 sm:border-r border-[#A7D7F9] flex sm:flex-col items-center sm:items-start gap-2 text-[11px]">
        <button type="button" onClick={() => navigate('https://en.wikipedia.org/wiki/Microsoft_Windows')} className="bg-transparent border-0 cursor-pointer flex items-center gap-2 sm:flex-col sm:gap-1">
          <WikipediaPuzzleGlobeSvg size={44} />
          <span className="font-serif font-bold text-xs tracking-wide">WIKIPEDIA</span>
        </button>
        <div className="flex sm:flex-col gap-1.5 flex-wrap text-[#0645AD]">
          {allSlugs.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => navigate(`https://en.wikipedia.org/wiki/${s}`)}
              className="text-left hover:underline cursor-pointer bg-transparent border-0 p-0 text-[10.5px]"
            >
              {WIKI_ARTICLES[s].title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => navigate(`https://en.wikipedia.org/wiki/${allSlugs[Math.floor(Math.random() * allSlugs.length)]}`)}
            className="text-left font-bold hover:underline cursor-pointer bg-transparent border-0 p-0 text-[10.5px]"
          >
            Random article
          </button>
        </div>
      </aside>

      {/* Main White Content Canvas */}
      <main className="flex-1 min-w-0 bg-white border-t border-[#A7D7F9] p-3 sm:p-5 space-y-3">
        <div className="flex items-center gap-1 border-b border-[#A7D7F9] text-[11px]">
          {(['article', 'edit', 'history'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1 border border-b-0 cursor-pointer capitalize ${
                tab === t ? 'bg-white border-[#A7D7F9] font-bold text-black' : 'bg-[#EEF5FC] border-transparent text-[#0645AD]'
              }`}
            >
              {t === 'edit' ? 'Edit (Sandbox)' : t === 'history' ? `View history (${slugRevs.length})` : 'Article'}
            </button>
          ))}
        </div>

        <h1 className="text-2xl font-serif border-b border-[#AAA] pb-1">{base.title}</h1>

        {tab === 'article' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-[12.5px] leading-relaxed">
            <div className="lg:col-span-8 space-y-3">
              <p>
                {currentLead}{' '}
                <button type="button" onClick={() => setCiteIdx(citeIdx === 0 ? null : 0)} className="text-[#0645AD] text-[10px] align-super cursor-pointer bg-transparent border-0 p-0">[1]</button>
              </p>
              <p>
                {base.body}{' '}
                <button type="button" onClick={() => setCiteIdx(citeIdx === 1 ? null : 1)} className="text-[#0645AD] text-[10px] align-super cursor-pointer bg-transparent border-0 p-0">[2]</button>
              </p>
              {citeIdx !== null && (
                <div className="p-2 bg-[#FFFBEB] border border-[#EAB308] text-[11px]">
                  <strong>[{citeIdx + 1}]</strong> {base.citations[citeIdx]}
                </div>
              )}
              <div className="text-[11px] flex flex-wrap gap-2 pt-1">
                <span className="font-bold">See also:</span>
                {allSlugs.filter((s) => s !== slug).map((s) => (
                  <button key={s} type="button" onClick={() => navigate(`https://en.wikipedia.org/wiki/${s}`)} className="text-[#0645AD] underline cursor-pointer bg-transparent border-0 p-0">
                    {WIKI_ARTICLES[s].title}
                  </button>
                ))}
                <button type="button" onClick={() => navigate('http://info.cern.ch')} className="text-[#0645AD] underline cursor-pointer bg-transparent border-0 p-0">
                  CERN 1993
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 border border-[#AAA] bg-[#F9F9F9] p-2.5 text-[11px] space-y-1.5 h-fit">
              <div className="text-center font-bold text-xs bg-[#CEE0F2] py-1">{base.title}</div>
              <div><strong>Initial release:</strong> {base.released}</div>
              <div><strong>Kernel:</strong> {base.kernel}</div>
              <div><strong>Developer:</strong> Microsoft</div>
            </div>
          </div>
        )}

        {tab === 'edit' && (
          <form onSubmit={saveEdit} className="space-y-2.5 text-[12px]">
            <textarea rows={5} value={draft} onChange={(e) => setDraft(e.target.value)} className="w-full p-2 border border-[#7F9DB9] font-mono text-[11.5px]" />
            <input type="text" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Edit summary (e.g. Added museum trivia)" className="w-full px-2 py-1 border border-[#7F9DB9]" />
            <div className="flex gap-2">
              <button type="submit" className="px-3 py-1 bg-[#3366CC] text-white font-bold border border-[#1E3A8A] cursor-pointer">Save page</button>
              <button type="button" onClick={revertOriginal} className="px-3 py-1 bg-[#EEE] border border-[#999] cursor-pointer">Revert to Original</button>
            </div>
          </form>
        )}

        {tab === 'history' && (
          <div className="space-y-2 text-[11.5px]">
            {store.overrides[slug] && (
              <button type="button" onClick={revertOriginal} className="px-2.5 py-1 bg-[#FEE2E2] border border-[#DC2626] text-[#991B1B] font-bold cursor-pointer">
                Revert to Original Version
              </button>
            )}
            {slugRevs.length === 0 ? (
              <div className="text-[#666]">No sandbox edits yet — click Edit (Sandbox) to leave a revision!</div>
            ) : (
              slugRevs.map((r, i) => (
                <div key={i} className="p-2 border-b border-[#DDD]">
                  <span className="font-mono text-[10.5px]">{r.time}</span> — <strong>{r.user}</strong> <em>({r.summary})</em>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
};

/* ========================================================================= */
/* 4. TWITTER (2011) — 140-CHAR COMPOSER, TRENDS & FAIL WHALE                */
/* ========================================================================= */

const TW_KEY = 'win_sim_tw11_v1';

interface TweetItem {
  id: string;
  handle: string;
  name: string;
  time: string;
  text: string;
  rts: number;
  faved?: boolean;
  tags: string[];
}

const DEFAULT_TWEETS: TweetItem[] = [
  { id: 'tw-1', handle: '@WindowsMuseum', name: 'Windows Museum', time: '2m', text: 'Exploring 40 years of operating systems right inside the browser! #Windows7 #HyperCam2', rts: 42, tags: ['#Windows7', '#HyperCam2'] },
  { id: 'tw-2', handle: '@RoverXP', name: 'Rover', time: '14m', text: 'Bring back the Search Companion! Woof! #ClippyComeback', rts: 19, tags: ['#ClippyComeback'] },
  { id: 'tw-3', handle: '@IE6_Survivor', name: 'IE6 Survivor', time: '31m', text: 'If you survived 3 stacked 2004 toolbars and pop-up blockers, you deserve a medal. #IE6MustDie', rts: 88, tags: ['#IE6MustDie'] },
  { id: 'tw-4', handle: '@Win7_Aero', name: 'Aero Glass', time: '1h', text: 'Translucent sky-blue window borders never go out of style. #Windows7', rts: 31, tags: ['#Windows7'] },
  { id: 'tw-5', handle: '@HyperCam2', name: 'Unregistered HyperCam', time: '2h', text: 'Top-left white watermark ready. Notepad open. Trance music playing. #HyperCam2', rts: 65, tags: ['#HyperCam2'] },
  { id: 'tw-6', handle: '@ClippyOfficial', name: 'Clippy', time: '4h', text: 'It looks like you are reading a 2011 tweet. Would you like help? #ClippyComeback', rts: 120, tags: ['#ClippyComeback'] },
];

export const Twitter2011Site: React.FC<ModernSiteRenderProps> = ({ lang, userProfile }) => {
  const isFa = lang === 'fa';
  const [tweets, setTweets] = useState<TweetItem[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(TW_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      /* ignore */
    }
    return DEFAULT_TWEETS;
  });
  const [draft, setDraft] = useState('');
  const [trend, setTrend] = useState<string>('#All');
  const [failWhale, setFailWhale] = useState(false);

  const remain = 140 - draft.length;

  const persistTweets = (next: TweetItem[]) => {
    setTweets(next);
    try {
      localStorage.setItem(TW_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const postTweet = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = draft.trim();
    if (!txt || remain < 0) return;
    if (txt.toLowerCase().includes('fail whale')) {
      setFailWhale(true);
      setDraft('');
      return;
    }
    const item: TweetItem = {
      id: `tw-${Date.now()}`,
      handle: `@${(userProfile?.displayName || 'traveler').replace(/\s+/g, '')}`,
      name: userProfile?.displayName || 'Time Traveler',
      time: 'now',
      text: txt,
      rts: 0,
      tags: ['#Windows7'],
    };
    persistTweets([item, ...tweets]);
    setDraft('');
  };

  const visible = useMemo(
    () => (trend === '#All' ? tweets : tweets.filter((t) => t.tags.includes(trend) || t.text.includes(trend))),
    [trend, tweets],
  );

  if (failWhale) {
    return (
      <div className="min-h-full w-full bg-[#C0DEED] flex flex-col items-center justify-center p-6 text-center gap-3">
        <div className="animate-bounce" style={{ animationDuration: '2.8s' }}>
          <FailWhaleSvg />
        </div>
        <h1 className="text-xl font-bold text-[#0F172A]">Twitter is over capacity.</h1>
        <p className="text-xs text-[#334155] max-w-sm">
          {isFa
            ? 'نهنگ خطای معروف سال ۲۰۱۱! سرورها موقتاً شلوغ هستند — برای بازگشت به تایم‌لاین کلیک کنید.'
            : 'Too many tweets! Please wait a moment and try again.'}
        </p>
        <button
          type="button"
          onClick={() => setFailWhale(false)}
          className="px-4 py-1.5 bg-[#00ACED] hover:bg-[#0284C7] text-white font-bold text-xs rounded cursor-pointer border border-[#0369A1]"
        >
          {isFa ? 'تلاش مجدد' : 'Try Reloading'}
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-full w-full bg-[#C0DEED] text-[#333] select-text overflow-x-hidden" style={{ fontFamily: '"Helvetica Neue", Arial, sans-serif' }}>
      {/* Classic Dark Top Bar */}
      <div className="h-9 bg-[#2D2D2D] text-white px-3 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2">
          <Twitter2011BirdSvg size={20} />
          <span className="font-bold">twitter</span>
          <span className="opacity-70 hidden sm:inline">Home · @Mentions · Who to Follow</span>
        </div>
        <button
          type="button"
          onClick={() => setFailWhale(true)}
          className="px-2 py-0.5 bg-[#33CCFF] text-black font-bold rounded-sm text-[10px] cursor-pointer"
        >
          Test Server Overload
        </button>
      </div>

      <div className="max-w-3xl mx-auto p-3 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <main className="sm:col-span-8 bg-white border border-[#BBD8E6] rounded-sm divide-y divide-[#EEE]">
          <form onSubmit={postTweet} className="p-3 bg-[#EBF7FC] space-y-2">
            <div className="flex justify-between text-[11px] font-bold">
              <span>What&apos;s happening?</span>
              <span className={remain < 0 ? 'text-red-600' : remain <= 20 ? 'text-amber-600' : 'text-[#555]'}>
                {remain}
              </span>
            </div>
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a 140-char tweet (try typing 'fail whale')..."
              className="w-full p-2 border border-[#A5CDE0] text-[12px] bg-white"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={remain < 0 || !draft.trim()}
                className="px-3.5 py-1 bg-[#33CCFF] disabled:opacity-45 text-white font-bold text-[11.5px] rounded-sm border border-[#0284C7] cursor-pointer"
              >
                Tweet
              </button>
            </div>
          </form>

          {visible.map((t) => (
            <div key={t.id} className="p-3 text-[12px] space-y-1">
              <div className="flex justify-between gap-2">
                <span><strong>{t.name}</strong> <span className="text-[#777] text-[11px]">{t.handle}</span></span>
                <span className="text-[10.5px] text-[#888]">{t.time}</span>
              </div>
              <p className="leading-snug">{t.text}</p>
              <div className="flex gap-3 text-[10.5px] text-[#0084B4]">
                <button
                  type="button"
                  onClick={() => persistTweets(tweets.map((x) => (x.id === t.id ? { ...x, rts: x.rts + 1 } : x)))}
                  className="hover:underline cursor-pointer bg-transparent border-0 p-0 text-[#0084B4]"
                >
                  Retweet ({t.rts})
                </button>
                <button
                  type="button"
                  onClick={() => persistTweets(tweets.map((x) => (x.id === t.id ? { ...x, faved: !x.faved } : x)))}
                  className="hover:underline cursor-pointer bg-transparent border-0 p-0"
                  style={{ color: t.faved ? '#D97706' : '#0084B4', fontWeight: t.faved ? 700 : 400 }}
                >
                  {t.faved ? '* Favorited' : '+ Favorite'}
                </button>
              </div>
            </div>
          ))}
        </main>

        <aside className="sm:col-span-4 space-y-2.5">
          <div className="bg-[#DDEEF6] border border-[#BBD8E6] p-2.5 space-y-1.5 text-[11px]">
            <div className="font-bold text-[#0F172A]">2011 Trends</div>
            {['#All', '#Windows7', '#HyperCam2', '#ClippyComeback', '#IE6MustDie'].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTrend(tag)}
                className={`block w-full text-left px-1.5 py-0.5 rounded-sm cursor-pointer ${
                  trend === tag ? 'bg-[#33CCFF] text-white font-bold' : 'text-[#0084B4] hover:underline'
                }`}
              >
                {tag === '#All' ? 'All Tweets' : tag}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
