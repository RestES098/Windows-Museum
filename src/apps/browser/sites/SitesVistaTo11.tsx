import React, { useEffect, useRef, useState } from 'react';
import { SITE_CATALOG, SiteViewportProps } from '../types';

const RELATED_VIDEOS = [
  { id: 'win7', title: 'Windows Evolution 1985–2009 Tribute', author: 'HyperCamPro', views: '1,402,891' },
  { id: 'xp', title: 'Windows XP Sound Remix (2009)', author: 'LunaBeats', views: '892,140' },
  { id: 'defrag', title: 'Satisfying Win 98 Defrag Time-Lapse', author: 'CRT_Master', views: '415,204' },
];

export const YouTube2009Site: React.FC<SiteViewportProps> = ({ onNavigate, userName }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(true);
  const [scrub, setScrub] = useState(34);
  const [videoIdx, setVideoIdx] = useState(0);
  const [stars, setStars] = useState(5);
  const [hoverStar, setHoverStar] = useState<number | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [comments, setComments] = useState([
    { user: 'FirstCommentGuy', text: 'First!!' },
    { user: 'AeroGlassFan', text: 'Rate 5 stars & subscribe!! Dreamscape always hits hard!' },
    { user: 'TimeTraveler26', text: 'Anyone watching this in 2026?' },
  ]);
  const [draft, setDraft] = useState('');

  const activeVid = RELATED_VIDEOS[videoIdx] ?? RELATED_VIDEOS[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    let timer = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const t = frame * 0.06;

      // Retro gradient backdrop
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, videoIdx === 1 ? '#082B78' : videoIdx === 2 ? '#064E3B' : '#0F172A');
      bg.addColorStop(1, '#1E293B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Animated Windows orbs / blocks tribute
      const colors = ['#F25022', '#7FBA00', '#00A4EF', '#FFB900'];
      for (let i = 0; i < 4; i++) {
        const angle = t + (i * Math.PI) / 2;
        const x = w / 2 + Math.cos(angle) * 44;
        const y = h / 2 + Math.sin(angle) * 26;
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(activeVid.title, w / 2, h - 22);

      // Unregistered HyperCam 2 Top-Left Watermark!
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(0, 0, 146, 17);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 10px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Unregistered HyperCam 2', 4, 12);

      if (playing) {
        frame++;
      }
    };

    draw();
    if (playing) {
      timer = window.setInterval(() => {
        draw();
        setScrub((s) => (s >= 100 ? 0 : s + 1));
      }, 90);
    }
    return () => {
      if (timer) window.clearInterval(timer);
    };
  }, [playing, videoIdx, activeVid.title]);

  return (
    <div className="p-4 bg-[#F6F6F6] text-black text-xs min-h-full space-y-3 select-text">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-300 pb-2">
        <div className="flex items-center gap-3">
          <div className="font-black text-xl tracking-tight">
            You<span className="bg-[#CC181E] text-white px-1.5 py-0.5 rounded">Tube</span>
          </div>
          <span className="text-[10px] text-neutral-500">Broadcast Yourself™ (2009)</span>
        </div>

        <div className="flex items-center gap-1">
          <input placeholder="Search 2009 videos..." className="px-2 py-1 border-2 border-[#FFCC00] bg-white w-44" />
          <button type="button" className="px-2.5 py-1 bg-[#E5E5E5] border border-neutral-400 font-bold cursor-pointer">
            Search
          </button>
        </div>

        <div className="flex gap-2 text-[11px]">
          <button type="button" onClick={() => onNavigate('http://www.facebook.com')} className="text-[#0033CC] underline cursor-pointer">Facebook 2009</button>
          <button type="button" onClick={() => onNavigate('http://www.twitter.com')} className="text-[#0033CC] underline cursor-pointer">Twitter 2009</button>
        </div>
      </div>

      {/* 2-Column Watch Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-2.5">
          <h1 className="text-base font-bold">{activeVid.title}</h1>

          {/* 4:3 Retro Flash Player */}
          <div className="bg-black border border-neutral-500 overflow-hidden">
            <canvas ref={canvasRef} width={440} height={240} className="w-full h-auto block" />
            <div className="bg-gradient-to-b from-[#444] to-[#222] text-white px-2.5 py-1.5 flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="px-2 py-0.5 bg-[#CC181E] font-bold rounded-xs cursor-pointer"
              >
                {playing ? '⏸' : '▶'}
              </button>
              <div className="flex-1 h-2 bg-neutral-700 rounded overflow-hidden">
                <div className="h-full bg-[#CC181E]" style={{ width: `${scrub}%` }} />
              </div>
              <span className="font-mono text-[10px]">01:14 / 03:20</span>
              <span className="px-1.5 py-0.5 bg-black border border-white/25 text-[9.5px] font-bold">360p</span>
            </div>
          </div>

          {/* 5 Yellow Stars Rating & Subscribe */}
          <div className="bg-white border border-neutral-300 p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <span className="font-bold mr-1">Rate:</span>
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onMouseEnter={() => setHoverStar(s)}
                  onMouseLeave={() => setHoverStar(null)}
                  onClick={() => setStars(s)}
                  className={`text-lg leading-none cursor-pointer ${
                    s <= (hoverStar ?? stars) ? 'text-[#FFCC00]' : 'text-neutral-300'
                  }`}
                >
                  *
                </button>
              ))}
              <span className="ml-1 text-[11px] text-neutral-600">({stars}/5 stars • {activeVid.views} views)</span>
            </div>

            <button
              type="button"
              onClick={() => setSubscribed((s) => !s)}
              className={`px-3 py-1 rounded font-bold cursor-pointer border ${
                subscribed
                  ? 'bg-neutral-200 border-neutral-400 text-neutral-800'
                  : 'bg-[#FFCC00] border-[#E0A800] text-black'
              }`}
            >
              {subscribed ? 'Subscribed' : '+ Subscribe'}
            </button>
          </div>

          {/* Description */}
          <div className="bg-white border border-neutral-300 p-2.5 text-[11px] space-y-1">
            <div className="font-bold">From: {activeVid.author} • Added: April 14, 2009</div>
            <div className="text-neutral-700">Song: 009 Sound System - Dreamscape (Web Audio Tribute) — Recorded with Notepad typing instructions!</div>
          </div>

          {/* Comments */}
          <div className="bg-white border border-neutral-300 p-3 space-y-2">
            <div className="font-bold">Text Comments ({comments.length})</div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                setComments((prev) => [{ user: userName, text: draft.trim() }, ...prev]);
                setDraft('');
              }}
              className="flex gap-1.5"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Post a 2009 comment..."
                className="flex-1 px-2 py-1 border border-neutral-400"
              />
              <button type="submit" className="px-3 py-1 bg-[#E5E5E5] border border-neutral-500 font-semibold cursor-pointer">
                Post Comment
              </button>
            </form>
            <div className="space-y-1.5">
              {comments.map((c, i) => (
                <div key={i} className="border-t pt-1.5 text-[11px]">
                  <span className="font-bold text-[#0033CC]">{c.user}: </span>
                  <span>{c.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Related Videos */}
        <aside className="bg-white border border-neutral-300 p-2.5 space-y-2 self-start">
          <div className="font-bold border-b pb-1">Related Videos</div>
          {RELATED_VIDEOS.map((v, i) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVideoIdx(i)}
              className={`w-full text-left p-2 border flex gap-2 cursor-pointer ${
                videoIdx === i ? 'bg-[#FFF9C4] border-amber-400' : 'border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              <div className="w-16 h-11 bg-slate-900 text-white flex items-center justify-center shrink-0 text-sm">▶</div>
              <div className="min-w-0">
                <div className="font-bold text-[#0033CC] truncate">{v.title}</div>
                <div className="text-[10px] text-neutral-500">{v.author} • {v.views} views</div>
              </div>
            </button>
          ))}
        </aside>
      </div>
    </div>
  );
};

export const Facebook2009Site: React.FC<SiteViewportProps> = ({ userName }) => {
  const [nav, setNav] = useState<'News Feed' | 'Status Updates' | 'Photos'>('News Feed');
  const [pokes, setPokes] = useState(4);
  const [farmAccepted, setFarmAccepted] = useState(false);
  const [statusDraft, setStatusDraft] = useState('');
  const [posts, setPosts] = useState([
    { id: 1, author: userName, text: 'is listening to Linkin Park on Winamp and customizing Aero Glass!', likes: 5, liked: false },
    { id: 2, author: 'Sara_Win7', text: 'just finished burning an MP3 CD at 24x in CD Burning ROM!', likes: 12, liked: false },
  ]);

  const postStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusDraft.trim()) return;
    setPosts((prev) => [{ id: Date.now(), author: userName, text: statusDraft.trim(), likes: 0, liked: false }, ...prev]);
    setStatusDraft('');
  };

  return (
    <div className="bg-[#E9EBEE] text-black text-xs min-h-full select-text">
      <div className="bg-[#3B5998] text-white px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="font-black text-lg tracking-tight">facebook</span>
          <span className="hidden sm:inline text-[11px] text-sky-100">Home | Profile | Friends | Inbox</span>
        </div>
        <span className="text-[11px]">2009 Edition</span>
      </div>

      <div className="max-w-4xl mx-auto p-3 grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Left Nav */}
        <div className="space-y-1">
          {(['News Feed', 'Status Updates', 'Photos'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setNav(item)}
              className={`w-full text-left px-2.5 py-1.5 rounded cursor-pointer ${
                nav === item ? 'bg-[#D8DFEA] font-bold text-[#3B5998]' : 'hover:bg-white/60'
              }`}
            >
              {item === 'News Feed' ? '[N]' : item === 'Status Updates' ? '[S]' : '[P]'} {item}
            </button>
          ))}
        </div>

        {/* Center Wall Feed */}
        <div className="md:col-span-2 space-y-2.5">
          <form onSubmit={postStatus} className="bg-white border border-[#D8DFEA] p-2.5 flex gap-1.5">
            <input
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value)}
              placeholder={`${userName} is...`}
              className="flex-1 px-2 py-1 border border-neutral-300"
            />
            <button type="submit" className="px-3 py-1 bg-[#5B74A8] text-white font-bold cursor-pointer">
              Share
            </button>
          </form>

          {posts.map((p) => (
            <div key={p.id} className="bg-white border border-[#D8DFEA] p-3 space-y-1.5">
              <div>
                <span className="font-bold text-[#3B5998]">{p.author}</span>{' '}
                <span>{p.text}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPosts((prev) =>
                    prev.map((x) =>
                      x.id === p.id
                        ? { ...x, liked: !x.liked, likes: x.liked ? x.likes - 1 : x.likes + 1 }
                        : x,
                    ),
                  )
                }
                className="text-[11px] text-[#3B5998] font-semibold cursor-pointer hover:underline"
              >
                {p.liked ? 'Unlike' : 'Like'} ({p.likes})
              </button>
            </div>
          ))}
        </div>

        {/* Right Pokes & FarmVille */}
        <div className="space-y-2.5">
          <div className="bg-white border border-[#D8DFEA] p-2.5 space-y-1.5">
            <div className="font-bold text-[#3B5998]">Pokes</div>
            <div>Tom poked you ({pokes}x).</div>
            <button
              type="button"
              onClick={() => setPokes((k) => k + 1)}
              className="w-full py-1 bg-[#5B74A8] text-white font-bold cursor-pointer"
            >
              Poke Back ({pokes})
            </button>
          </div>

          <div className="bg-[#FFFDE7] border border-amber-300 p-2.5 space-y-1.5">
            <div className="font-bold text-emerald-800">FarmVille Request</div>
            <p className="text-[11px]">Ali_98 wants to send you a Mystery Seed &amp; White Fence!</p>
            <button
              type="button"
              onClick={() => setFarmAccepted(true)}
              className="w-full py-1 bg-emerald-600 text-white font-bold cursor-pointer"
            >
              {farmAccepted ? 'Gift Accepted!' : 'Accept Gift'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Twitter2009Site: React.FC<SiteViewportProps> = ({ userName }) => {
  const [status, setStatus] = useState('');
  const [tweets, setTweets] = useState([
    { u: 'Win7Fan', t: 'Aero Glass + swirling orbs boot screen = peak 2009 perfection.' },
    { u: 'RetroCoder', t: 'Waiting 45 minutes to copy a 500MB file in XP... ETA: 19 years!' },
  ]);
  const [failWhale, setFailWhale] = useState(false);

  const left = 140 - status.length;

  return (
    <div className="bg-[#9AE4E8] text-black text-xs min-h-full p-4 space-y-3 select-text">
      <div className="max-w-lg mx-auto bg-white rounded-xl border border-[#8EC1DA] p-4 space-y-3 shadow">
        <div className="flex items-center justify-between">
          <span className="text-2xl font-black text-[#33CCFF] tracking-tight">twitter</span>
          <button
            type="button"
            onClick={() => setFailWhale((w) => !w)}
            className="px-2.5 py-1 rounded bg-[#00ACEE] text-white font-bold cursor-pointer"
          >
            {failWhale ? 'Return to Timeline' : 'Trigger Fail Whale'}
          </button>
        </div>

        {failWhale ? (
          <div className="p-6 bg-[#E1F5FE] border border-[#8EC1DA] rounded-lg text-center space-y-2">
            <div className="text-xl font-bold font-mono">[ FAIL WHALE ]</div>
            <div className="text-base font-bold text-[#01579B]">Twitter is over capacity.</div>
            <p className="text-[11px] text-neutral-700">Too many tweets! Please wait a moment and try again.</p>
          </div>
        ) : (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!status.trim() || left < 0) return;
                setTweets((p) => [{ u: userName, t: status.trim() }, ...p]);
                setStatus('');
              }}
              className="space-y-1.5"
            >
              <div className="flex justify-between font-bold text-neutral-700">
                <span>What are you doing?</span>
                <span className={left < 0 ? 'text-red-600' : 'text-neutral-500'}>{left}</span>
              </div>
              <textarea
                rows={2}
                maxLength={140}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full p-2 border border-neutral-400 rounded outline-none"
              />
              <div className="flex justify-end">
                <button type="submit" className="px-3.5 py-1 rounded bg-[#33CCFF] text-white font-bold cursor-pointer">
                  update
                </button>
              </div>
            </form>

            <div className="divide-y pt-2">
              {tweets.map((tw, i) => (
                <div key={i} className="py-2">
                  <b className="text-[#0084B4]">@{tw.u}:</b> {tw.t}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const Bing2009Site: React.FC<SiteViewportProps> = ({ onNavigate }) => {
  const [spot, setSpot] = useState<string | null>(null);
  const [q, setQ] = useState('');

  return (
    <div
      className="min-h-full p-6 text-white flex flex-col justify-between relative select-none"
      style={{
        background: 'linear-gradient(135deg, #0F294A 0%, #1E5F74 52%, #F59E0B 100%)',
      }}
    >
      <div className="flex items-center gap-3 max-w-xl">
        <span className="text-3xl font-bold tracking-tight">bing</span>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onNavigate(q.toLowerCase().includes('youtube') ? 'http://www.youtube.com' : 'http://www.google.com');
          }}
          className="flex-1 flex bg-white rounded-xs overflow-hidden border-2 border-[#F59E0B]"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Bing 2009 Decision Engine..."
            className="flex-1 px-3 py-1.5 text-black outline-none select-text"
          />
          <button type="submit" className="px-3 bg-[#F59E0B] text-black font-bold cursor-pointer">Go</button>
        </form>
      </div>

      {/* Interactive White Square Trivia Hotspots */}
      <div className="flex items-center gap-6 my-8">
        {[
          { id: 'h1', info: 'Did you know? Windows 7 Aero Glass dynamically refracts the wallpaper underneath!' },
          { id: 'h2', info: '2009 Hotspot: Click Favorites to explore YouTube 2009 & Facebook 2009!' },
        ].map((h) => (
          <button
            key={h.id}
            type="button"
            onClick={() => setSpot(h.info)}
            className="w-6 h-6 border-2 border-white bg-white/25 hover:bg-white/60 cursor-pointer transition-colors"
            title="Hover/Click Bing Trivia Hotspot"
          />
        ))}
        {spot && (
          <div className="p-2.5 bg-black/75 border border-white/40 text-xs max-w-xs">{spot}</div>
        )}
      </div>

      <div className="text-[11px] opacity-80">Bing 2009 Scenic Background • Decision Engine</div>
    </div>
  );
};

export const MsnMetro2012Site: React.FC<SiteViewportProps> = ({ onNavigate }) => {
  const [article, setArticle] = useState<string | null>(null);

  return (
    <div className="p-5 bg-[#004E64] text-white text-xs min-h-full space-y-4 select-none">
      <div className="text-2xl font-light tracking-tight">msn • 2012 Metro Portal</div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {[
          { t: 'Tech: Windows 8 Live Tiles Launch', bg: '#00ABA9', body: 'Sharp zero-radius tiles replace traditional Aero glass across PCs & tablets.' },
          { t: 'Weather: 22°C Sunny', bg: '#1BA1E2', body: 'Clear skies across your time-travel desktop today.' },
          { t: 'Entertainment: YouTube 2009', bg: '#E51400', url: 'http://www.youtube.com' },
          { t: 'Finance: 1998 vs 2012', bg: '#F09609', url: 'http://www.yahoo.com' },
          { t: 'Sports & Arcade', bg: '#339933', url: 'http://www.miniclip.com' },
          { t: 'Edge Time Machine', bg: '#6366F1', url: 'edge://newtab' },
        ].map((tile) => (
          <button
            key={tile.t}
            type="button"
            onClick={() => {
              if (tile.url) onNavigate(tile.url);
              else if (tile.body) setArticle(tile.body);
            }}
            style={{ background: tile.bg }}
            className="p-4 text-left font-light text-sm hover:brightness-110 cursor-pointer min-h-[84px] flex items-end"
          >
            {tile.t}
          </button>
        ))}
      </div>
      {article && <div className="p-3 bg-black/40 border border-white/25">{article}</div>}
    </div>
  );
};

export const EdgeModernNewTab: React.FC<SiteViewportProps> = ({ onNavigate }) => {
  const [q, setQ] = useState('');
  const filtered = SITE_CATALOG.filter((s) => {
    const query = q.trim().toLowerCase();
    if (!query) return true;
    return (
      s.title.toLowerCase().includes(query) ||
      s.year.includes(query) ||
      s.desc.toLowerCase().includes(query)
    );
  });

  return (
    <div className="min-h-full p-5 bg-gradient-to-br from-slate-900 via-[#0F172A] to-[#1E1B4B] text-white text-xs space-y-5">
      <div className="max-w-2xl mx-auto text-center space-y-3 pt-2">
        <div className="text-2xl font-bold tracking-tight">Microsoft Edge • Web Time Machine (1991 → 2026)</div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search any era site (e.g. cern, yahoo, myspace, youtube, fail whale)..."
          className="w-full px-4 py-2.5 rounded-full bg-white/15 border border-white/25 text-white placeholder-slate-300 outline-none select-text"
        />
      </div>

      <div className="max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
        {filtered
          .filter((s) => s.url !== 'edge://newtab')
          .map((s) => (
            <button
              key={s.url}
              type="button"
              onClick={() => onNavigate(s.url)}
              className="p-3 rounded-xl bg-white/10 hover:bg-sky-500/25 border border-white/15 text-left cursor-pointer transition-all"
            >
              <div className="text-[10px] font-mono text-sky-300">{s.year}</div>
              <div className="font-semibold truncate mt-0.5">{s.title}</div>
              <div className="text-[10.5px] text-slate-300 line-clamp-2 mt-1">{s.desc}</div>
            </button>
          ))}
      </div>
    </div>
  );
};

export const GitHubSimRepoSite: React.FC<SiteViewportProps> = ({ onNavigate }) => {
  const [starred, setStarred] = useState(false);
  const stars = 1985 + (starred ? 1 : 0);

  return (
    <div className="min-h-full p-5 bg-[#0D1117] text-[#E6EDF3] text-xs space-y-4 select-text">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] pb-3">
        <div>
          <div className="text-base font-bold text-[#58A6FF]">hossein-eslami / windows-evolution-sim</div>
          <div className="text-[11px] text-[#8B949E]">Interactive 9-Era Windows OS Evolution Simulator (1985–Present)</div>
        </div>
        <button
          type="button"
          onClick={() => setStarred((s) => !s)}
          className={`px-3 py-1.5 rounded-md border font-semibold cursor-pointer ${
            starred
              ? 'bg-[#FACC15]/20 border-[#FACC15] text-[#FACC15]'
              : 'bg-[#21262D] border-[#30363D] hover:bg-[#30363D]'
          }`}
        >
          {starred ? '* Starred' : '+ Star'} • {stars}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-lg bg-[#161B22] border border-[#30363D] space-y-2">
          <div className="font-bold">Open-Source Stack</div>
          <div className="flex flex-wrap gap-1.5">
            {['React', 'TypeScript', 'Tailwind CSS', 'Web Audio API', 'Canvas 2D'].map((t) => (
              <span key={t} className="px-2 py-0.5 rounded-full bg-[#388BFD]/15 text-[#58A6FF] border border-[#388BFD]/40">
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="p-3.5 rounded-lg bg-[#161B22] border border-[#30363D] space-y-1.5">
          <div className="font-bold">Windows Museum · Collector's Edition Highlights</div>
          <p className="text-[#8B949E]">• 9 Living Windows Eras, 9 Browsers, 18 Historical Web Tributes</p>
          <p className="text-[#8B949E]">• Shared Time-Travel VFS, BIOS, Setup Wizards &amp; 16 Achievements</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('edge://newtab')}
        className="px-3 py-1.5 rounded-md bg-[#238636] text-white font-semibold cursor-pointer"
      >
        ← Return to Edge Web Time Machine
      </button>
    </div>
  );
};

export const BrowserError404Page: React.FC<SiteViewportProps> = ({ url, era, onNavigate }) => {
  if (era === '10' || era === '11') {
    return (
      <div className="min-h-full p-8 bg-slate-900 text-slate-100 flex flex-col items-center justify-center text-center gap-3">
        <div className="text-2xl font-mono font-bold">[DINO]</div>
        <h1 className="text-lg font-bold">Hmmm… can&apos;t reach this page</h1>
        <p className="text-xs text-slate-400 max-w-md">
          <b>{url}</b> isn&apos;t in the 1991–2026 Web Time Machine archive. Try jumping to a classic site below:
        </p>
        <button
          type="button"
          onClick={() => onNavigate('edge://newtab')}
          className="px-4 py-1.5 rounded-full bg-sky-600 text-white font-semibold cursor-pointer"
        >
          Open Web Time Machine
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white text-black font-sans text-xs min-h-full space-y-3 max-w-xl select-text">
      <div className="flex items-center gap-3 border-b border-neutral-300 pb-3">
        {/* Iconic Blue i-in-circle Info Graphic */}
        <svg width="34" height="34" viewBox="0 0 32 32" className="shrink-0">
          <circle cx="16" cy="16" r="14" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.5" />
          <circle cx="16" cy="10" r="2" fill="#FFFFFF" />
          <rect x="14.2" y="14" width="3.6" height="10" fill="#FFFFFF" />
        </svg>
        <div>
          <h1 className="text-lg font-bold text-[#003399]">The page cannot be displayed</h1>
          <div className="text-[11px] text-neutral-600">Cannot find server or DNS Error — Internet Explorer</div>
        </div>
      </div>

      <p>The page you are looking for ({url}) is currently unavailable or not indexed in this archive.</p>
      <ul className="list-disc pl-5 space-y-1 text-neutral-700">
        <li>Check your 56k dial-up modem connection or URL spelling.</li>
        <li>
          <button
            type="button"
            onClick={() => onNavigate(era === 'xp' ? 'http://www.google.com' : 'http://www.yahoo.com')}
            className="text-[#0000CC] underline cursor-pointer"
          >
            Return to Home Portal
          </button>
        </li>
      </ul>
    </div>
  );
};
