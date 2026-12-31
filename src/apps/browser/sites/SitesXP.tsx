import React, { useState } from 'react';
import { useWindowManager } from '../../../kernel/windowManager';
import { SITE_CATALOG, SiteViewportProps } from '../types';

export const Google2003Site: React.FC<SiteViewportProps> = ({ onNavigate }) => {
  const [tab, setTab] = useState<'Web' | 'Images' | 'Groups' | 'Directory' | 'News'>('Web');
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState<string | null>(null);

  const runSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(query.trim() || 'windows evolution');
  };

  const handleLucky = () => {
    const picks = [
      'http://www.geocities.com/SiliconValley/98',
      'http://www.myspace.com/tom',
      'http://www.youtube.com',
      'http://www.miniclip.com',
    ];
    const q = query.toLowerCase();
    if (q.includes('game')) onNavigate('http://www.miniclip.com');
    else if (q.includes('tom') || q.includes('myspace')) onNavigate('http://www.myspace.com/tom');
    else onNavigate(picks[Math.floor(Math.random() * picks.length)]);
  };

  const matches = searched
    ? SITE_CATALOG.filter((s) => {
        const q = searched.toLowerCase();
        return (
          s.title.toLowerCase().includes(q) ||
          s.desc.toLowerCase().includes(q) ||
          s.url.toLowerCase().includes(q)
        );
      })
    : [];

  return (
    <div className="p-5 bg-white text-black font-sans text-xs min-h-full flex flex-col items-center select-text">
      <div className="w-full max-w-xl flex flex-col items-center gap-3 mt-4">
        {/* Classic Serif Multicolored Google Logo with Soft Drop Shadow */}
        <div
          className="text-5xl font-serif font-bold tracking-tight select-none"
          style={{ textShadow: '2px 2px 3px rgba(0,0,0,0.16)' }}
        >
          <span className="text-[#1645C0]">G</span>
          <span className="text-[#D62D20]">o</span>
          <span className="text-[#FFA700]">o</span>
          <span className="text-[#1645C0]">g</span>
          <span className="text-[#008744]">l</span>
          <span className="text-[#D62D20]">e</span>
        </div>

        {/* Classic Blue-Bordered Tabs */}
        <div className="flex items-center gap-3 text-xs pt-1">
          {(['Web', 'Images', 'Groups', 'Directory', 'News'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-2 py-0.5 cursor-pointer ${
                tab === t
                  ? 'bg-[#3366CC] text-white font-bold rounded-xs'
                  : 'text-[#0000CC] underline hover:bg-sky-50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <form onSubmit={runSearch} className="w-full flex flex-col items-center gap-2.5">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${tab} (e.g. hotmail, myspace, youtube, miniclip)...`}
            className="w-full max-w-md px-3 py-1.5 border border-neutral-500 shadow-inner text-sm outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-3.5 py-1 bg-[#F1F1F1] border border-neutral-400 hover:border-neutral-700 font-medium cursor-pointer"
            >
              Google Search
            </button>
            <button
              type="button"
              onClick={handleLucky}
              className="px-3.5 py-1 bg-[#F1F1F1] border border-neutral-400 hover:border-neutral-700 font-medium cursor-pointer"
            >
              I&apos;m Feeling Lucky
            </button>
          </div>
        </form>

        {/* Authentic 2003 Blue-Link / Green-URL Results */}
        {searched && (
          <div className="w-full pt-4 border-t border-neutral-200 space-y-3">
            <div className="bg-[#E5ECF9] border-t border-[#3366CC] px-2.5 py-1 text-[11px] flex justify-between">
              <span><b>{tab}</b> results for <b>{searched}</b></span>
              <span>{(matches.length || SITE_CATALOG.length)} nostalgic matches (0.04 seconds)</span>
            </div>

            {(matches.length > 0 ? matches : SITE_CATALOG.slice(0, 6)).map((item) => (
              <div key={item.url} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate(item.url)}
                  className="text-sm text-[#0000CC] underline font-medium cursor-pointer text-left"
                >
                  {item.title}
                </button>
                <div className="text-[11px] text-neutral-800">{item.desc}</div>
                <div className="text-[11px] text-[#008000]">{item.url} - {item.year} Cached</div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-4 text-[11px]">
          <button type="button" onClick={() => onNavigate('http://www.hotmail.com')} className="text-[#0000CC] underline cursor-pointer">MSN Hotmail 2004</button>
          <button type="button" onClick={() => onNavigate('http://www.myspace.com/tom')} className="text-[#0000CC] underline cursor-pointer">MySpace (Tom)</button>
          <button type="button" onClick={() => onNavigate('http://en.wikipedia.org')} className="text-[#0000CC] underline cursor-pointer">Wikipedia 2004</button>
          <button type="button" onClick={() => onNavigate('http://www.miniclip.com')} className="text-[#0000CC] underline cursor-pointer">Miniclip Arcade</button>
        </div>

        <div className="text-[11px] text-neutral-500 pt-2">
          ©2003 Google - Searching 3,307,998,701 web pages
        </div>
      </div>
    </div>
  );
};

interface MailItem {
  id: number;
  from: string;
  subject: string;
  date: string;
  body: string;
}

const HOTMAIL_INBOX: MailItem[] = [
  {
    id: 0,
    from: 'Lucky_Friend_2004@hotmail.com',
    subject: 'FW: FW: Send this to 12 friends before midnight!!',
    date: 'Thu 4/15/2004',
    body: 'If you forward this chain letter to 12 buddies on MSN Messenger before midnight, your 56k dial-up connection will magically download at 64 kbps! Ignore at your own risk!! ^_^',
  },
  {
    id: 1,
    from: 'YahooMessenger@yahoo-inc.com',
    subject: 'Ali_98 invited you to chat on Yahoo! Messenger',
    date: 'Wed 4/14/2004',
    body: 'Ali_98 is online and wants to send you a BUZZ!!! Open Yahoo! Messenger from the Start Menu to join the room.',
  },
  {
    id: 2,
    from: 'Sara_XP@msn.com',
    subject: 'FW: FW: RE: Funny_Cats.pps (1.4 MB)',
    date: 'Tue 4/13/2004',
    body: 'Omg open this PowerPoint slideshow immediately lol!! Wait 4 minutes for it to download over 56k first.',
  },
  {
    id: 3,
    from: 'MSN Hotmail Staff',
    subject: 'Welcome to MSN Hotmail (2 MB Storage)',
    date: 'Mon 4/12/2004',
    body: 'Thank you for choosing MSN Hotmail! Your account includes 2 MB of free webmail storage. Remember to empty your Junk E-Mail folder regularly.',
  },
];

export const Hotmail2004Site: React.FC<SiteViewportProps> = () => {
  const [selectedId, setSelectedId] = useState(0);
  const [folder, setFolder] = useState<'Inbox' | 'Junk' | 'Sent' | 'Trash'>('Inbox');
  const activeMail = HOTMAIL_INBOX.find((m) => m.id === selectedId) ?? HOTMAIL_INBOX[0];

  return (
    <div className="bg-[#D6E3F2] text-black text-xs min-h-full flex flex-col select-text">
      {/* Top Tabs */}
      <div className="bg-[#336699] text-white px-3 pt-2 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <span className="font-black text-base mr-3">MSN Hotmail</span>
          {(['Home', 'Mail', 'Calendar', 'Contacts'] as const).map((t) => (
            <span
              key={t}
              className={`px-3 py-1 rounded-t text-[11px] font-semibold ${
                t === 'Mail' ? 'bg-[#D6E3F2] text-black' : 'bg-[#254B73] text-white/85'
              }`}
            >
              {t}
            </span>
          ))}
        </div>
        <span className="text-[11px] opacity-85">XP_PowerUser@hotmail.com</span>
      </div>

      {/* 2 MB Storage Warning Bar */}
      <div className="mx-3 mt-2 px-3 py-1 bg-[#FFF9C4] border border-amber-500 text-[11px] flex items-center justify-between">
        <span>[!] <b>2 MB Storage — 87% Full!</b> Delete large .pps attachments to stay under quota.</span>
        <span className="font-mono">1.74 / 2.00 MB</span>
      </div>

      <div className="p-3 flex-1 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        {/* Left Folders */}
        <div className="bg-white border border-[#9BB5D6] p-2 space-y-1">
          {[
            ['Inbox', 'Inbox (4)'],
            ['Junk', 'Junk E-Mail (19)'],
            ['Sent', 'Sent Messages'],
            ['Trash', 'Trash Can'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFolder(key as typeof folder)}
              className={`w-full text-left px-2 py-1 rounded cursor-pointer ${
                folder === key ? 'bg-[#336699] text-white font-bold' : 'hover:bg-[#EBF2FA]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Message List + Reader */}
        <div className="sm:col-span-3 flex flex-col gap-2">
          <div className="bg-white border border-[#9BB5D6] divide-y">
            {HOTMAIL_INBOX.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`w-full text-left px-3 py-1.5 flex items-center justify-between gap-2 cursor-pointer ${
                  selectedId === m.id ? 'bg-[#DCE8F8] font-bold' : 'hover:bg-[#F5F8FC]'
                }`}
              >
                <span className="truncate">{m.subject}</span>
                <span className="text-[10.5px] text-neutral-500 shrink-0">{m.date}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 bg-white border border-[#9BB5D6] p-3.5 space-y-2">
            <div className="font-bold text-sm text-[#003366]">{activeMail.subject}</div>
            <div className="text-[11px] text-neutral-600 border-b pb-1.5">
              From: <b>{activeMail.from}</b> • {activeMail.date}
            </div>
            <p className="leading-relaxed text-neutral-900 pt-1">{activeMail.body}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const MySpace2005Site: React.FC<SiteViewportProps> = ({ userName }) => {
  const [isFriend, setIsFriend] = useState(true);
  const [songPlaying, setSongPlaying] = useState(false);
  const [comments, setComments] = useState([
    { author: 'xX_Skater2005_Xx', text: 'Thanks for the add Tom!! PC looks sick with XP Luna!' },
    { author: 'Winamp_DJ', text: 'Loving your profile song!! Top 8 forever ^_^' },
  ]);
  const [draft, setDraft] = useState('');

  const top8 = ['Tom', userName, 'Rover', 'Clippy', 'Merlin', 'Win98', 'Aero7', 'XP_Luna'];

  return (
    <div className="bg-[#E5E5E5] text-black text-xs min-h-full select-text">
      <div className="bg-[#003399] text-white px-4 py-2 flex items-center justify-between">
        <span className="font-bold text-base">MySpace.com • A Place for Friends</span>
        <span className="text-[11px] text-sky-200">Home | Browse | Search | Music | Videos</span>
      </div>

      <div className="max-w-3xl mx-auto p-3 grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Left Profile Column */}
        <div className="space-y-3">
          <div className="bg-white border border-[#6699CC] p-3 space-y-2">
            <div className="text-lg font-bold">Tom</div>
            <div className="flex gap-3 items-center">
              <div className="w-24 h-24 bg-gradient-to-br from-slate-200 to-slate-400 border border-black flex items-center justify-center relative shrink-0">
                <span className="text-sm font-mono font-bold">[TOM]</span>
                <span className="absolute bottom-1 text-[8px] font-bold bg-white/80 px-1">whiteboard</span>
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="font-bold">&ldquo;:-)&rdquo;</div>
                <div>Male, Santa Monica</div>
                <div className="px-1.5 py-0.5 bg-emerald-100 border border-emerald-500 text-emerald-800 font-bold animate-pulse inline-block">
                  [ON] Online Now!
                </div>
                <div>Mood: nostalgic B-)</div>
              </div>
            </div>

            <div className="border-t pt-2 flex gap-1.5">
              <button
                type="button"
                onClick={() => setIsFriend((f) => !f)}
                className="flex-1 py-1 bg-[#D6E4F7] border border-[#6699CC] font-bold text-[#003399] cursor-pointer"
              >
                {isFriend ? 'Friends' : '+ Add to Friends'}
              </button>
            </div>
          </div>

          {/* Embedded Retro Flash Music Player */}
          <div className="bg-black text-[#00FF66] border border-[#6699CC] p-2.5 font-mono space-y-1.5">
            <div className="text-[10px] text-amber-300">MySpace Profile Song Player</div>
            <div className="truncate font-bold">01. My_2005_Angst_Mix.mp3</div>
            <button
              type="button"
              onClick={() => setSongPlaying((s) => !s)}
              className="px-2.5 py-0.5 bg-emerald-600 text-white font-bold cursor-pointer"
            >
              {songPlaying ? '⏸ Pause' : '▶ Play Profile Track'}
            </button>
          </div>
        </div>

        {/* Right Blurbs + Top 8 + Comments Wall */}
        <div className="md:col-span-2 space-y-3">
          <div className="bg-white border border-[#FF9933] p-3 space-y-1.5">
            <div className="bg-[#FFCC99] text-[#FF6600] font-bold px-2 py-0.5">About Me:</div>
            <p className="leading-relaxed">
              I&apos;m Tom and I&apos;m here to help you explore Windows XP&apos;s Internet Explorer 6! Always happy to be your first default friend on the early social web.
            </p>
          </div>

          <div className="bg-white border border-[#FF9933] p-3 space-y-2">
            <div className="bg-[#FFCC99] text-[#FF6600] font-bold px-2 py-0.5">
              Tom&apos;s Top 8 Friends
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-[10.5px]">
              {top8.map((name) => (
                <div key={name} className="p-1.5 bg-[#F4F7FC] border border-neutral-300">
                  <div className="text-xs font-mono font-bold">[U]</div>
                  <div className="font-semibold text-[#003399] truncate">{name}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#FF9933] p-3 space-y-2">
            <div className="bg-[#FFCC99] text-[#FF6600] font-bold px-2 py-0.5">
              Friends&apos; Comments ({comments.length})
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                setComments((prev) => [{ author: userName, text: draft.trim() }, ...prev]);
                setDraft('');
              }}
              className="flex gap-1.5"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Leave a 2005 wall comment..."
                className="flex-1 px-2 py-1 border border-neutral-400"
              />
              <button type="submit" className="px-3 py-1 bg-[#003399] text-white font-bold cursor-pointer">
                Post
              </button>
            </form>
            <div className="space-y-1.5">
              {comments.map((c, i) => (
                <div key={i} className="p-2 bg-[#FFF3E0] border border-[#FFD180]">
                  <span className="font-bold text-[#003399]">{c.author}: </span>
                  <span>{c.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Wikipedia2004Site: React.FC<SiteViewportProps> = ({ onNavigate }) => {
  const [section, setSection] = useState<'intro' | '90s' | 'xp'>('intro');

  return (
    <div className="bg-[#F9F9F9] text-black text-xs min-h-full flex select-text">
      {/* Classic MonoBook Left Sidebar */}
      <aside className="w-36 shrink-0 p-3 border-r border-[#AAAAAA] space-y-3 text-[11px]">
        <div className="text-center space-y-1">
          <div className="w-16 h-16 mx-auto rounded-full bg-neutral-200 border border-neutral-400 flex items-center justify-center text-2xl">
            WEB
          </div>
          <div className="font-serif font-bold tracking-widest">WIKIPEDIA</div>
          <div className="text-[9px] text-neutral-500">The Free Encyclopedia (2004)</div>
        </div>
        <div className="bg-white border border-[#AAAAAA] p-2 space-y-1">
          <div className="font-bold border-b pb-0.5">Sections</div>
          <button type="button" onClick={() => setSection('intro')} className="block text-[#002BB8] underline cursor-pointer">1. Overview</button>
          <button type="button" onClick={() => setSection('90s')} className="block text-[#002BB8] underline cursor-pointer">2. Windows 95/98</button>
          <button type="button" onClick={() => setSection('xp')} className="block text-[#002BB8] underline cursor-pointer">3. Windows XP</button>
        </div>
      </aside>

      {/* Main Content + MonoBook Tabs */}
      <div className="flex-1 flex flex-col">
        <div className="flex gap-1 px-4 pt-2 border-b border-[#AAAAAA] bg-[#F3F3F3]">
          <span className="px-3 py-1 bg-white border border-b-0 border-[#AAAAAA] font-bold -mb-px">Article</span>
          <span className="px-3 py-1 bg-[#E8F2F8] border border-b-0 border-[#AAAAAA] text-[#002BB8]">Discussion</span>
          <span className="px-3 py-1 bg-[#E8F2F8] border border-b-0 border-[#AAAAAA] text-[#002BB8]">Edit this page</span>
        </div>

        <div className="flex-1 bg-white p-5 space-y-3">
          <h1 className="text-2xl font-serif border-b border-[#AAAAAA] pb-1">Microsoft Windows (1985–2001)</h1>
          {section === 'intro' && (
            <p className="leading-relaxed">
              <b>Microsoft Windows</b> began in November 1985 with Windows 1.0 running atop MS-DOS, before evolving through Windows 3.1, the revolutionary Windows 95 Start Menu, and Windows XP&apos;s Luna desktop.
            </p>
          )}
          {section === '90s' && (
            <p className="leading-relaxed">
              Windows 95 introduced the 32-bit taskbar, Start button, and Internet Explorer, followed by Windows 98 SE and 56k dial-up portals like{' '}
              <button type="button" onClick={() => onNavigate('http://www.yahoo.com')} className="text-[#002BB8] underline cursor-pointer">Yahoo!</button>.
            </p>
          )}
          {section === 'xp' && (
            <p className="leading-relaxed">
              Released in 2001, Windows XP unified the consumer and NT kernels under the blue Luna aesthetic, Search Companion Rover, and Internet Explorer 6.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export const Miniclip2004Site: React.FC<SiteViewportProps> = () => {
  const [flashModal, setFlashModal] = useState<string | null>(null);

  return (
    <div className="bg-[#0F2C59] text-white text-xs min-h-full p-4 space-y-4 select-none relative">
      <div className="bg-gradient-to-r from-[#FF6600] to-[#FACC15] text-black p-3 rounded font-black text-xl tracking-wide flex justify-between items-center">
        <span>MINICLIP.COM — 2004 FLASH ARCADE</span>
        <span className="text-xs font-bold bg-white px-2 py-0.5 rounded">FREE GAMES</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => useWindowManager.getState().open('minesweeper')}
          className="p-3 rounded bg-white text-black border-2 border-emerald-400 text-center space-y-1 cursor-pointer hover:scale-[1.03] transition-transform"
        >
          <div className="text-sm font-mono font-bold">[BOMB]</div>
          <div className="font-bold">Minesweeper Classic</div>
          <div className="text-[10px] text-emerald-700 font-bold">▶ PLAYABLE NOW!</div>
        </button>

        {['Bubble Trouble', 'Heli Attack 2', '8 Ball Pool'].map((game) => (
          <button
            key={game}
            type="button"
            onClick={() => setFlashModal(game)}
            className="p-3 rounded bg-white text-black border-2 border-amber-400 text-center space-y-1 cursor-pointer hover:scale-[1.03] transition-transform"
          >
            <div className="text-sm font-mono font-bold">[GAME]</div>
            <div className="font-bold">{game}</div>
            <div className="text-[10px] text-amber-700 font-semibold">Macromedia Flash 7</div>
          </button>
        ))}
      </div>

      {flashModal && (
        <div className="p-3.5 bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-xl flex items-center justify-between gap-3">
          <div>
            <div className="font-bold text-[#003399]">[!] Adobe Flash Player Plugin Required</div>
            <div className="text-[11px]">
              <b>{flashModal}</b> requires Flash 7.0! Try <b>Minesweeper Classic</b> above — it runs natively right inside the OS!
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFlashModal(null)}
            className="px-3 py-1 bg-[#D4D0C8] border border-neutral-500 font-semibold cursor-pointer"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
};
