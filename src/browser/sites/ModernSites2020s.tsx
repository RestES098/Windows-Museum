import React, { useEffect, useRef, useState } from 'react';
import { saveFileToVfsDownloads } from '../RetroBrowserShell';
import { emitOsNotification } from '../../system/EraNotificationToast';
import type { ModernSiteRenderProps } from '../modernBrowserTypes';
import {
  AiModelBadgeSvg,
  GitHubOctocatSvg,
  IG_ERA_ARTWORKS,
  VerifiedBadgeSvg,
} from './Modern2020sArt';

/* ========================================================================= */
/* 1. INSTAGRAM (@windowsmuseum) — STORIES, DOUBLE-TAP & FILTER LAB          */
/* ========================================================================= */

const IG_KEY = 'win_sim_ig20_v1';

const IG_FILTERS: Array<{ id: string; label: string; css: string }> = [
  { id: 'normal', label: 'Normal', css: 'none' },
  { id: 'clarendon', label: 'Clarendon', css: 'contrast(1.22) saturate(1.32)' },
  { id: '1977', label: '1977 Retro', css: 'contrast(1.08) brightness(1.1) sepia(0.32)' },
  { id: 'inkwell', label: 'Inkwell', css: 'grayscale(1) contrast(1.18)' },
  { id: 'crt', label: 'CRT Scan', css: 'contrast(1.15) saturate(1.25) hue-rotate(-8deg)' },
];

export const InstagramSite: React.FC<ModernSiteRenderProps> = ({
  darkMode,
  lang,
  navigate,
  userProfile,
}) => {
  const isFa = lang === 'fa';
  const [following, setFollowing] = useState(false);
  const [layout, setLayout] = useState<'feed' | 'grid'>('feed');
  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(IG_KEY) || '{}').liked ?? [];
    } catch {
      return [];
    }
  });
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(IG_KEY) || '{}').saved ?? [];
    } catch {
      return [];
    }
  });
  const [comments, setComments] = useState<Record<string, string[]>>(() => {
    try {
      return JSON.parse(localStorage.getItem(IG_KEY) || '{}').comments ?? {};
    } catch {
      return {};
    }
  });
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [postFilters, setPostFilters] = useState<Record<string, string>>({});
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);

  // Story Viewer state
  const [storyIdx, setStoryIdx] = useState<number | null>(null);
  const [seenStories, setSeenStories] = useState<number[]>([]);
  const [storyPaused, setStoryPaused] = useState(false);
  const [storyPct, setStoryPct] = useState(0);
  const [reactions, setReactions] = useState<Array<{ id: number; glyph: string; left: number }>>([]);

  useEffect(() => {
    try {
      localStorage.setItem(IG_KEY, JSON.stringify({ liked: likedIds, saved: savedIds, comments }));
    } catch {
      /* ignore */
    }
  }, [likedIds, savedIds, comments]);

  useEffect(() => {
    if (storyIdx === null || storyPaused) return;
    const id = window.setInterval(() => {
      setStoryPct((p) => {
        if (p >= 100) {
          if (storyIdx < 4) {
            setSeenStories((s) => (s.includes(storyIdx) ? s : [...s, storyIdx]));
            setStoryIdx(storyIdx + 1);
            return 0;
          }
          setStoryIdx(null);
          return 0;
        }
        return p + 2.5;
      });
    }, 125);
    return () => window.clearInterval(id);
  }, [storyIdx, storyPaused]);

  const toggleLike = (id: string, burst = false) => {
    setLikedIds((prev) => (prev.includes(id) ? (burst ? prev : prev.filter((x) => x !== id)) : [...prev, id]));
    if (burst) {
      setHeartBurstId(id);
      window.setTimeout(() => setHeartBurstId(null), 650);
    }
  };

  const toggleFollow = () => {
    const next = !following;
    setFollowing(next);
    if (next) {
      emitOsNotification({
        title: isFa ? 'دنبال شد: @windowsmuseum' : 'Following @windowsmuseum',
        body: isFa ? 'ممنون که موزه ویندوز را دنبال می‌کنید!' : 'You are now following Windows Museum · Collector\'s Edition!',
        appName: 'Instagram',
        iconKind: 'system',
      });
    }
  };

  const fireReaction = (glyph: string) => {
    const id = Date.now() + Math.random();
    setReactions((prev) => [...prev.slice(-8), { id, glyph, left: 25 + Math.random() * 50 }]);
    window.setTimeout(() => setReactions((prev) => prev.filter((r) => r.id !== id)), 1100);
  };

  const bg = darkMode ? 'bg-[#000000] text-white' : 'bg-[#FAFAFA] text-[#111]';
  const card = darkMode ? 'bg-[#121212] border-[#262626]' : 'bg-white border-[#DBDBDB]';
  const storyItems = IG_ERA_ARTWORKS.slice(0, 5);

  return (
    <div className={`min-h-full w-full p-2.5 sm:p-4 select-text overflow-x-hidden ${bg}`} style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif' }}>
      <div className="max-w-xl mx-auto space-y-3">
        {/* Verified Profile Header */}
        <div className={`p-3 rounded-lg border flex items-center justify-between gap-3 flex-wrap ${card}`}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full p-[2px] bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] shrink-0">
              <div className="w-full h-full rounded-full bg-[#0F172A] flex items-center justify-center text-white font-black text-sm">WM</div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-bold text-sm">
                <span>windowsmuseum</span>
                <VerifiedBadgeSvg size={14} />
              </div>
              <div className="text-[10.5px] opacity-75">
                6 posts · 40.2K followers · Windows Museum · Collector's Edition
              </div>
              <div className="flex gap-2 text-[10.5px] mt-0.5">
                <button type="button" onClick={() => navigate('https://museum.ai/studio')} className="text-[#0095F6] font-semibold hover:underline cursor-pointer bg-transparent border-0 p-0">museum.ai</button>
                <button type="button" onClick={() => navigate('https://github.com/RestES098/windows-museum')} className="text-[#0095F6] font-semibold hover:underline cursor-pointer bg-transparent border-0 p-0">RestES098/windows-museum</button>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleFollow}
            className={`px-3.5 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
              following ? 'bg-slate-500/25 border border-slate-400/50' : 'bg-[#0095F6] text-white'
            }`}
          >
            {following ? 'Following' : 'Follow'}
          </button>
        </div>

        {/* Auto-Advancing Story Ring Bar */}
        <div className={`p-2.5 rounded-lg border flex items-center gap-3 overflow-x-auto scrollbar-none ${card}`}>
          {storyItems.map((st, idx) => {
            const seen = seenStories.includes(idx);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setStoryIdx(idx);
                  setStoryPct(0);
                  setSeenStories((s) => (s.includes(idx) ? s : [...s, idx]));
                }}
                className="flex flex-col items-center gap-1 shrink-0 cursor-pointer bg-transparent border-0 p-0"
              >
                <div
                  className={`w-14 h-14 rounded-full p-[2.5px] ${
                    seen ? 'bg-slate-400/60' : 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]'
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden border-2 border-white/80">
                    {st.renderSvg()}
                  </div>
                </div>
                <span className="text-[10px] font-medium">{st.eraLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Feed / Grid Switcher */}
        <div className="flex items-center justify-center gap-2 text-xs font-bold">
          <button type="button" onClick={() => setLayout('feed')} className={`px-4 py-1 border-b-2 cursor-pointer ${layout === 'feed' ? 'border-[#0095F6]' : 'border-transparent opacity-60'}`}>Feed</button>
          <button type="button" onClick={() => setLayout('grid')} className={`px-4 py-1 border-b-2 cursor-pointer ${layout === 'grid' ? 'border-[#0095F6]' : 'border-transparent opacity-60'}`}>Grid</button>
        </div>

        {layout === 'grid' ? (
          <div className="grid grid-cols-3 gap-1">
            {IG_ERA_ARTWORKS.map((p) => (
              <button key={p.id} type="button" onClick={() => setLayout('feed')} className="aspect-[4/3] overflow-hidden cursor-pointer border-0 p-0">
                {p.renderSvg()}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {IG_ERA_ARTWORKS.map((post) => {
              const liked = likedIds.includes(post.id);
              const saved = savedIds.includes(post.id);
              const activeFilter = IG_FILTERS.find((f) => f.id === (postFilters[post.id] ?? 'normal')) ?? IG_FILTERS[0];
              const pComments = comments[post.id] ?? [];
              return (
                <article key={post.id} className={`rounded-lg border overflow-hidden ${card}`}>
                  <div className="px-3 py-2 flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5">windowsmuseum <VerifiedBadgeSvg size={12} /></span>
                    <span className="text-[10px] opacity-65">{post.eraLabel}</span>
                  </div>

                  {/* Artwork with Double-Tap Heart Burst */}
                  <div
                    onDoubleClick={() => toggleLike(post.id, true)}
                    className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer bg-black select-none"
                  >
                    <div className="w-full h-full transition-all duration-200" style={{ filter: activeFilter.css }}>
                      {post.renderSvg()}
                    </div>
                    {heartBurstId === post.id && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center animate-ping">
                        <svg width="64" height="64" viewBox="0 0 24 24" fill="#FFFFFF" className="drop-shadow-2xl" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" /></svg>
                      </div>
                    )}
                  </div>

                  {/* Filter Lab Strip */}
                  <div className="px-3 py-1.5 flex items-center gap-1 overflow-x-auto scrollbar-none border-b border-slate-500/15 text-[10px]">
                    <span className="opacity-60 font-bold shrink-0 mr-1">Filter:</span>
                    {IG_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPostFilters((pf) => ({ ...pf, [post.id]: f.id }))}
                        className={`px-2 py-0.5 rounded-full border shrink-0 cursor-pointer ${
                          activeFilter.id === f.id ? 'bg-[#0095F6] text-white border-[#0095F6] font-bold' : 'border-slate-500/30 opacity-75'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-base">
                        <button type="button" onClick={() => toggleLike(post.id)} className="cursor-pointer bg-transparent border-0 p-0" style={{ color: liked ? '#ED4956' : undefined }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" /></svg>
                        </button>
                        <span className="font-bold text-xs">{(post.likes + (liked ? 1 : 0)).toLocaleString()} likes</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSavedIds((s) => (s.includes(post.id) ? s.filter((x) => x !== post.id) : [...s, post.id]))}
                        className="text-xs font-bold cursor-pointer bg-transparent border-0 p-0"
                        style={{ color: saved ? '#0095F6' : undefined }}
                      >
                        {saved ? 'Saved' : 'Save'}
                      </button>
                    </div>
                    <p className="leading-snug">
                      <strong>windowsmuseum</strong> {isFa ? post.captionFa : post.captionEn}
                    </p>
                    {pComments.map((cm, idx) => (
                      <div key={idx} className="text-[11px] opacity-90">{cm}</div>
                    ))}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const txt = (commentDrafts[post.id] ?? '').trim();
                        if (!txt) return;
                        setComments((prev) => ({
                          ...prev,
                          [post.id]: [...(prev[post.id] ?? []), `${userProfile?.displayName || 'visitor'}: ${txt}`],
                        }));
                        setCommentDrafts((d) => ({ ...d, [post.id]: '' }));
                      }}
                      className="pt-1 flex gap-2"
                    >
                      <input
                        type="text"
                        value={commentDrafts[post.id] ?? ''}
                        onChange={(e) => setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))}
                        placeholder="Add a comment..."
                        className="flex-1 min-w-0 bg-transparent border-b border-slate-500/30 py-0.5 text-[11px] focus:outline-none"
                      />
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Story Viewer Modal */}
      {storyIdx !== null && (
        <div
          className="fixed inset-0 z-[130] bg-black/92 flex items-center justify-center p-4"
          onPointerDown={() => setStoryPaused(true)}
          onPointerUp={() => setStoryPaused(false)}
          onClick={() => setStoryIdx(null)}
        >
          <div className="relative w-full max-w-xs aspect-[9/15] rounded-2xl overflow-hidden bg-slate-950 border border-white/20 flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-1 p-2 z-20">
              {storyItems.map((_, i) => (
                <div key={i} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                  <div className="h-full bg-white" style={{ width: i < storyIdx ? '100%' : i === storyIdx ? `${storyPct}%` : '0%' }} />
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between px-3 z-20 text-white text-xs font-bold">
              <span>{storyItems[storyIdx].eraLabel}</span>
              <button type="button" onClick={() => setStoryIdx(null)} className="text-lg cursor-pointer bg-transparent border-0 text-white">×</button>
            </div>
            <div className="flex-1 flex flex-col justify-center p-3 gap-3">
              <div className="rounded-xl overflow-hidden aspect-[4/3]">{storyItems[storyIdx].renderSvg()}</div>
              <p className="text-white text-xs text-center">{isFa ? storyItems[storyIdx].captionFa : storyItems[storyIdx].captionEn}</p>
            </div>
            <div className="flex justify-center gap-4 pb-4 z-20">
              {['Love', 'Wow', 'Clap'].map((g) => (
                <button key={g} type="button" onClick={() => fireReaction(g)} className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-lg cursor-pointer border-0">
                  {g}
                </button>
              ))}
            </div>
            {reactions.map((r) => (
              <span key={r.id} className="pointer-events-none absolute bottom-14 text-2xl animate-bounce" style={{ left: `${r.left}%` }}>{r.glyph}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ========================================================================= */
/* 2. GITHUB (RestES098/windows-museum) — CODE EXPLORER, README & ISSUES     */
/* ========================================================================= */

const GH_KEY = 'win_sim_gh25_v1';

const REPO_FILES: Record<string, string> = {
  'README.md': `# Windows Museum · Collector's Edition\n\nInteractive 9-Era OS Evolution Simulator (1985–2026) with 14 live websites.\n\n- 100% Client-Side: React, TypeScript, Tailwind, Canvas & Web Audio\n- 9 Authentic Eras: 1.0 → 3.1 → 95/98 SE → XP → Vista → 7 → 8/8.1 → 10 → 11\n- 14 Interactive Websites: BBS 1985 through AI Studio 2026`,
  'package.json': `{\n  "name": "windows-museum",\n  "version": "3.0.0",\n  "private": true,\n  "scripts": {\n    "dev": "vite",\n    "build": "tsc --noEmit && vite build"\n  }\n}`,
  'src/App.tsx': `export const App = () => {\n  // Coordinates 9 Windows eras, EraNotificationToast & Collector Studio\n  return <WindowsMuseumShell version="3.0" />;\n};`,
  'src/browser/ModernBrowserShell.tsx': `// Multi-tab engine: Vista IE7, Win7 IE8, Win8 Metro, Win10 Chrome, Win11 Mica\nexport const MAX_TABS = 6;`,
  'src/system/CollectorCardExporter.ts': `// High-res 1800x1125 procedural HTML5 Canvas Collector Cards\nexport const COLLECTOR_CARD_WIDTH = 1800;\nexport const COLLECTOR_CARD_HEIGHT = 1125;`,
  'src/system/EraNotificationToast.tsx': `// XP/Vista/7 yellow tray balloons + Win8 Metro + Win10/11 Fluent toasts\nexport const OS_NOTIFY_EVENT = 'wes:os-notify';`,
};

interface GhIssue {
  id: number;
  title: string;
  label: string;
  author: string;
  comments: string[];
}

const DEFAULT_ISSUES: GhIssue[] = [
  { id: 42, title: 'WinRAR 40-day evaluation still running after 25 years', label: 'wontfix', author: 'Win98Fan', comments: ['Closed as expected historical behavior.'] },
  { id: 19, title: 'Windows 8.0 Start button missing', label: 'by-design', author: 'MetroSurfer', comments: ['Switch to Windows 8.1 to restore it!'] },
  { id: 7, title: 'Rover refuses to stop digging inside My Computer', label: 'feature', author: 'XpLover', comments: ['We will never remove the good boy.'] },
];

export const GitHubSite: React.FC<ModernSiteRenderProps> = ({ darkMode, navigate, userProfile }) => {
  const [tab, setTab] = useState<'code' | 'issues' | 'prs' | 'commits'>('code');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [starred, setStarred] = useState<boolean>(() => {
    try { return Boolean(JSON.parse(localStorage.getItem(GH_KEY) || '{}').starred); } catch { return false; }
  });
  const [issues, setIssues] = useState<GhIssue[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(GH_KEY) || '{}').issues;
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch { /* ignore */ }
    return DEFAULT_ISSUES;
  });
  const [newIssueTitle, setNewIssueTitle] = useState('');

  useEffect(() => {
    try { localStorage.setItem(GH_KEY, JSON.stringify({ starred, issues })); } catch { /* ignore */ }
  }, [starred, issues]);

  const toggleStar = () => {
    const next = !starred;
    setStarred(next);
    if (next) {
      emitOsNotification({
        title: 'Starred RestES098/windows-museum!',
        body: 'Thanks for starring Windows Museum · Collector\'s Edition!',
        appName: 'GitHub',
        iconKind: 'system',
      });
    }
  };

  const fileIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIssueTitle.trim()) return;
    setIssues((prev) => [
      { id: 43 + prev.length, title: newIssueTitle.trim(), label: 'museum', author: userProfile?.displayName || 'visitor', comments: [] },
      ...prev,
    ]);
    setNewIssueTitle('');
    emitOsNotification({ title: 'Issue Filed!', body: 'Added to simulated GitHub Issues.', appName: 'GitHub', iconKind: 'system' });
  };

  const bg = darkMode ? 'bg-[#0D1117] text-[#E6EDF3]' : 'bg-white text-[#1F2328]';
  const panel = darkMode ? 'bg-[#161B22] border-[#30363D]' : 'bg-[#F6F8FA] border-[#D0D7DE]';
  const border = darkMode ? 'border-[#30363D]' : 'border-[#D0D7DE]';

  return (
    <div className={`min-h-full w-full p-3 sm:p-4 select-text overflow-x-hidden ${bg}`} style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <div className="max-w-4xl mx-auto space-y-3">
        {/* Repo Header */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-sm sm:text-base">
            <GitHubOctocatSvg size={22} />
            <span className="text-[#58A6FF] font-semibold">RestES098</span>
            <span>/</span>
            <span className="font-bold">windows-museum</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] border ${border}`}>Public Preview</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              data-testid="github-download-zip-btn"
              onClick={() => {
                saveFileToVfsDownloads(
                  'windows-museum-v3-source.txt',
                  'Windows Museum · Collector\'s Edition — Repository Snapshot\nRepo: RestES098/windows-museum\nAuthor: Hossein Eslami\nContents: 9-Era Shell, Studio Audio DSP, 14 Retro & Modern Websites, Shared VFS, Live Terminal & Classic Arcade.\nSaved cleanly into C:\\Downloads.',
                  'github.com',
                );
                emitOsNotification({
                  title: 'Download ZIP Saved',
                  body: 'windows-museum-v3-source.txt saved to C:\\Downloads',
                  appName: 'GitHub',
                  iconKind: 'system',
                });
              }}
              className="px-2.5 py-1 rounded-md bg-[#238636] hover:bg-[#2EA043] text-white font-semibold cursor-pointer"
            >
              Download ZIP
            </button>
            <button type="button" onClick={toggleStar} className={`px-2.5 py-1 rounded-md border font-semibold cursor-pointer ${panel}`}>
              {starred ? 'Starred' : 'Star'} ({starred ? 1285 : 1284})
            </button>
            <span className={`px-2.5 py-1 rounded-md border ${panel}`}>Fork 142</span>
          </div>
        </div>

        {/* Tabs */}
        <div className={`flex items-center gap-1 border-b text-xs ${border}`}>
          {([
            { id: 'code', label: 'Code' },
            { id: 'issues', label: `Issues (${issues.length})` },
            { id: 'prs', label: 'Pull Requests (2)' },
            { id: 'commits', label: 'Commits' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setTab(t.id); setSelectedFile(null); }}
              className={`px-3 py-1.5 border-b-2 cursor-pointer font-semibold ${tab === t.id ? 'border-[#F78166]' : 'border-transparent opacity-70'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'code' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8 space-y-3">
              {selectedFile ? (
                <div className={`rounded-md border overflow-hidden ${border}`}>
                  <div className={`px-3 py-1.5 border-b flex justify-between text-xs font-mono ${panel}`}>
                    <span>{selectedFile}</span>
                    <button type="button" onClick={() => setSelectedFile(null)} className="text-[#58A6FF] cursor-pointer bg-transparent border-0">← Back to tree</button>
                  </div>
                  <pre className="p-3 m-0 text-[11px] font-mono overflow-x-auto leading-relaxed">{REPO_FILES[selectedFile]}</pre>
                </div>
              ) : (
                <>
                  <div className={`rounded-md border divide-y text-xs ${border}`}>
                    {Object.keys(REPO_FILES).map((file) => (
                      <button
                        key={file}
                        type="button"
                        onClick={() => setSelectedFile(file)}
                        className="w-full px-3 py-1.5 text-left hover:bg-sky-500/10 cursor-pointer flex justify-between bg-transparent border-0"
                      >
                        <span className="font-mono text-[#58A6FF]">{file}</span>
                        <span className="text-[10px] opacity-60">Collector's Edition</span>
                      </button>
                    ))}
                  </div>
                  <div className={`rounded-md border p-4 space-y-2 text-xs ${border}`}>
                    <h2 className="text-base font-bold">Windows Museum · Collector's Edition</h2>
                    <p className="opacity-85 leading-relaxed">
                      40 years of Windows (1985–2026) rebuilt as a pure client-side interactive museum featuring 9 eras, 14 live websites, synthesized Web Audio, and 1800×1125 Collector Cards.
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button type="button" onClick={() => navigate('https://www.youtube.com/watch?v=winxp2009')} className="px-2 py-0.5 rounded bg-[#238636] text-white font-semibold cursor-pointer text-[11px]">Try YouTube 2009</button>
                      <button type="button" onClick={() => navigate('https://museum.ai/studio')} className="px-2 py-0.5 rounded bg-[#1F6FEB] text-white font-semibold cursor-pointer text-[11px]">Open AI Studio 2026</button>
                    </div>
                  </div>
                </>
              )}
            </div>
            <aside className="md:col-span-4 space-y-3 text-xs">
              <div className={`p-3 rounded-md border space-y-2 ${panel}`}>
                <div className="font-bold">About</div>
                <p className="text-[11px] opacity-80">Museum-grade interactive Windows OS Evolution Simulator curated by Hossein Eslami.</p>
                <div className="h-2 rounded-full overflow-hidden flex">
                  <span className="h-full bg-[#3178C6]" style={{ width: '88.4%' }} />
                  <span className="h-full bg-[#563D7C]" style={{ width: '8.2%' }} />
                  <span className="h-full bg-[#E34C26]" style={{ width: '3.4%' }} />
                </div>
                <div className="text-[10px] opacity-75">TypeScript 88.4% · CSS 8.2% · HTML 3.4%</div>
              </div>
            </aside>
          </div>
        )}

        {tab === 'issues' && (
          <div className="space-y-2.5">
            <form onSubmit={fileIssue} className="flex gap-2">
              <input type="text" value={newIssueTitle} onChange={(e) => setNewIssueTitle(e.target.value)} placeholder="Open a new museum issue..." className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-md border text-xs bg-transparent ${border}`} />
              <button type="submit" className="px-3 py-1.5 rounded-md bg-[#238636] text-white font-bold text-xs cursor-pointer">New Issue</button>
            </form>
            <div className={`rounded-md border divide-y text-xs ${border}`}>
              {issues.map((iss) => (
                <div key={iss.id} className="p-2.5 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-emerald-500">#{iss.id}</span>
                    <span className="font-semibold">{iss.title}</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 border border-amber-500/40 text-[10px]">{iss.label}</span>
                  </div>
                  <div className="text-[10.5px] opacity-70">opened by {iss.author} · {iss.comments[0] ?? 'No comments yet.'}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'prs' && (
          <div className={`rounded-md border divide-y text-xs ${border}`}>
            <div className="p-3"><strong>#88</strong> feat: 9-Era Adaptive Architecture <span className="text-purple-400 font-bold">(Merged)</span></div>
            <div className="p-3"><strong>#94</strong> feat: 14-Site Interactive Web Time Machine (1985–2026) <span className="text-purple-400 font-bold">(Merged)</span></div>
          </div>
        )}

        {tab === 'commits' && (
          <div className={`rounded-md border divide-y text-xs font-mono ${border}`}>
            <div className="p-2.5">a14d3c9 — feat(web): launch Instagram, GitHub &amp; AI Studio 2026</div>
            <div className="p-2.5">8c4d2e1 — feat(web2): YouTube 2009 Canvas, Facebook Poke &amp; Fail Whale</div>
            <div className="p-2.5">4f4c3b0 — feat(classic): BBS 1985, CERN, Yahoo! 98, GeoCities &amp; Google 03</div>
            <div className="p-2.5">1e4b9a2 — feat(studio): 1800×1125 3D Collector Card Studio</div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 3. AI STUDIO 2026 — 3-MODEL CURATOR & ACTIONABLE CHIPS                    */
/* ========================================================================= */

type AiModelId = 'opus' | 'neon' | 'carbon';

interface AiChatMessage {
  role: 'user' | 'assistant';
  model?: AiModelId;
  text: string;
  chips?: Array<{ label: string; url: string }>;
}

const AI_MODELS: Array<{ id: AiModelId; name: string; color: string; style: string }> = [
  { id: 'opus', name: 'Claude Opus 5.5', color: '#D97757', style: 'Architecture & Deep Craft' },
  { id: 'neon', name: 'Gemini 4 Neon', color: '#38BDF8', style: 'Fast & Playful Explorer' },
  { id: 'carbon', name: 'Gemini 4 Carbon', color: '#A78BFA', style: 'Precision Museum Historian' },
];

function buildMuseumAnswer(query: string, model: AiModelId, isFa: boolean): { text: string; chips: Array<{ label: string; url: string }> } {
  const q = query.toLowerCase();
  const prefix =
    model === 'opus'
      ? isFa ? '[Opus 5.5] ' : '[Opus 5.5] '
      : model === 'neon'
        ? isFa ? '[Neon] ' : '[Neon] '
        : isFa ? '[Carbon] ' : '[Carbon] ';

  if (q.includes('youtube') || q.includes('hypercam') || q.includes('یوتیوب')) {
    return {
      text: `${prefix}${isFa ? 'یوتیوب ۲۰۰۹ با پخش‌کننده ۶۰fps Canvas، واترمارک Unregistered HyperCam 2، امتیاز ۵ ستاره زرد و سینت‌سایزر اصلی ۲۰۰۹ آماده است!' : 'YouTube 2009 features a live 60fps Canvas player with the iconic Unregistered HyperCam 2 watermark, 5-star yellow ratings, and original 2009 synth pad audio.'}`,
      chips: [{ label: isFa ? 'باز کردن یوتیوب ۲۰۰۹ ↗' : 'Open YouTube 2009 ↗', url: 'https://www.youtube.com/watch?v=winxp2009' }],
    };
  }
  if (q.includes('easter') || q.includes('راز') || q.includes('gravity') || q.includes('dino') || q.includes('دایناسور')) {
    return {
      text: `${prefix}${isFa ? 'ایستر اگ‌های محبوب موزه: google gravity و do a barrel roll در گوگل ۲۰۰۳، نهنگ خطای Twitter 2011، about:mozilla، تلنگر در فیس‌بوک ۲۰۰۹ و بازی آفلاین Dino Runner!' : 'Try Google Gravity & do a barrel roll in Google 2003, the 2011 Fail Whale on Twitter, about:mozilla, Facebook Pokes, and the playable offline Chrome Dino Runner!'}`,
      chips: [
        { label: isFa ? 'گوگل ۲۰۰۳ ↗' : 'Google 2003 ↗', url: 'http://www.google.com' },
        { label: isFa ? 'بازی دایناسور ↗' : 'Dino Runner ↗', url: 'chrome://dino' },
      ],
    };
  }
  if (q.includes('github') || q.includes('کد') || q.includes('مخزن') || q.includes('arch')) {
    return {
      text: `${prefix}${isFa ? 'موزه ویندوز · نسخه کلکسیونی با React، TypeScript، Canvas و Web Audio ساخته شده و توسط Hossein Eslami (RestES098) در حالت Orchestrator طراحی شده است.' : "Windows Museum · Collector's Edition is built 100% client-side with React, TypeScript, Tailwind CSS, HTML5 Canvas, and Web Audio — orchestrated by Hossein Eslami (RestES098)."}`,
      chips: [{ label: isFa ? 'مشاهده مخزن GitHub ↗' : 'Open GitHub Repo ↗', url: 'https://github.com/RestES098/windows-museum' }],
    };
  }
  return {
    text: `${prefix}${isFa ? 'این موزه ۹ نسل ویندوز (۱۹۸۵ تا ۲۰۲۶) و ۱۴ وب‌سایت زنده را در یک تجربه تعاملی گرد هم آورده است. روی چیپ‌های زیر بزنید تا مستقیماً وارد شوید!' : "Windows Museum · Collector's Edition unites 9 living Windows eras (1985–2026) and 14 interactive websites. Tap any action chip below to jump right in!"}`,
    chips: [
      { label: 'YouTube 2009 ↗', url: 'https://www.youtube.com/watch?v=winxp2009' },
      { label: 'Facebook 2009 ↗', url: 'https://www.facebook.com/home.php' },
      { label: 'Hotmail 2MB ↗', url: 'http://www.hotmail.com' },
      { label: 'Dino Runner ↗', url: 'chrome://dino' },
    ],
  };
}

export const AiStudio2026Site: React.FC<ModernSiteRenderProps> = ({
  darkMode,
  lang,
  navigate,
}) => {
  const isFa = lang === 'fa';
  const [model, setModel] = useState<AiModelId>('neon');
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      role: 'assistant',
      model: 'neon',
      text: isFa
        ? 'سلام! من دستیار هوشمند موزه ویندوز (۲۰۲۶) هستم. درباره ۹ نسل ویندوز، ۱۴ وب‌سایت یا ایستر اگ‌های مخفی بپرس!'
        : 'Welcome to AI Studio 2026! Ask me about any of the 9 Windows eras, 14 interactive sites, or hidden Easter eggs.',
      chips: [
        { label: isFa ? 'یوتیوب ۲۰۰۹ ↗' : 'YouTube 2009 ↗', url: 'https://www.youtube.com/watch?v=winxp2009' },
        { label: isFa ? 'بازی Dino ↗' : 'Play Dino ↗', url: 'chrome://dino' },
      ],
    },
  ]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const ask = (raw: string) => {
    const q = raw.trim();
    if (!q || streaming) return;
    setInput('');
    const ans = buildMuseumAnswer(q, model, isFa);
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: q },
      { role: 'assistant', model, text: '', chips: [] },
    ]);
    setStreaming(true);
    let idx = 0;
    timerRef.current = window.setInterval(() => {
      idx = Math.min(ans.text.length, idx + 4);
      setMessages((prev) => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last?.role === 'assistant') {
          copy[copy.length - 1] = {
            ...last,
            text: ans.text.slice(0, idx),
            chips: idx >= ans.text.length ? ans.chips : [],
          };
        }
        return copy;
      });
      if (idx >= ans.text.length) {
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setStreaming(false);
      }
    }, 16);
  };

  const activeModel = AI_MODELS.find((m) => m.id === model) ?? AI_MODELS[1];
  const bg = darkMode ? 'bg-[#070B14] text-slate-100' : 'bg-[#F8FAFC] text-slate-900';

  return (
    <div className={`min-h-full w-full p-3 sm:p-5 flex flex-col gap-3 select-text overflow-x-hidden ${bg}`} style={{ fontFamily: 'Inter, "Segoe UI", sans-serif' }}>
      <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col gap-3">
        {/* 3-Model Orchestrator Selector */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <AiModelBadgeSvg color={activeModel.color} size={18} />
            <span className="font-extrabold text-sm">AI Studio 2026</span>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {AI_MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setModel(m.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold border cursor-pointer transition-all"
                style={
                  model === m.id
                    ? { background: `${m.color}28`, borderColor: m.color, color: darkMode ? '#FFFFFF' : '#0F172A' }
                    : { borderColor: 'rgba(148,163,184,0.35)', opacity: 0.72 }
                }
              >
                <AiModelBadgeSvg color={m.color} size={11} />
                <span>{m.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-2.5 min-h-[180px]">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`p-3 rounded-2xl text-xs leading-relaxed border ${
                msg.role === 'user'
                  ? 'ml-auto max-w-[82%] bg-sky-600 text-white border-sky-500'
                  : darkMode
                    ? 'max-w-[92%] bg-white/[0.06] border-white/15'
                    : 'max-w-[92%] bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div>{msg.text}</div>
              {msg.chips && msg.chips.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {msg.chips.map((ch) => (
                    <button
                      key={ch.url}
                      type="button"
                      onClick={() => navigate(ch.url, true)}
                      className="px-2.5 py-1 rounded-full text-[10.5px] font-bold border cursor-pointer"
                      style={{ background: `${activeModel.color}22`, borderColor: `${activeModel.color}80` }}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Starter Prompts */}
        <div className="flex flex-wrap gap-1.5 text-[10.5px]">
          {(isFa
            ? ['رازها و ایستر اگ‌ها کدامند؟', 'درباره یوتیوب ۲۰۰۹ بگو', 'معماری و مخزن GitHub؟']
            : ['List hidden Easter eggs', 'Tell me about YouTube 2009', 'Show GitHub & architecture']
          ).map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => ask(prompt)}
              className="px-2.5 py-1 rounded-full border border-slate-500/30 hover:bg-sky-500/15 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Composer */}
        <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isFa ? 'از دستیار هوشمند موزه بپرسید...' : 'Ask the Museum Curator AI...'}
            className={`flex-1 min-w-0 px-3.5 py-2 rounded-full border text-xs focus:outline-none ${
              darkMode ? 'bg-white/[0.08] border-white/20 text-white' : 'bg-white border-slate-300'
            }`}
          />
          <button
            type="submit"
            disabled={streaming}
            className="px-4 py-2 rounded-full text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            style={{ background: activeModel.color }}
          >
            {isFa ? 'ارسال' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
};
