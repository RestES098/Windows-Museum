import React, { useState } from 'react';

export interface RetroSiteMeta {
  url: string;
  title: string;
  year: string;
}

export const RETRO_SITES: RetroSiteMeta[] = [
  { url: 'http://info.cern.ch', title: 'CERN 1993', year: '1993' },
  { url: 'http://www.yahoo1998.com', title: 'Yahoo! 1998', year: '1998' },
  { url: 'http://www.msn1999.com', title: 'MSN 1999', year: '1999' },
  { url: 'http://www.geocities1997.com', title: 'GeoCities 1997', year: '1997' },
  { url: 'http://www.altavista1998.com', title: 'AltaVista 1998', year: '1998' },
  { url: 'http://www.google2003.com', title: 'Google 2003', year: '2003' },
  { url: 'http://mail.hotmail2004.com', title: 'Hotmail 2004', year: '2004' },
  { url: 'http://www.myspace2005.com', title: 'MySpace 2005', year: '2005' },
  { url: 'http://en.wikipedia2004.org', title: 'Wikipedia 2004', year: '2004' },
  { url: 'http://www.miniclip2004.com', title: 'Miniclip 2004', year: '2004' },
  { url: 'http://www.youtube2009.com', title: 'YouTube 2009', year: '2009' },
  { url: 'http://www.facebook2009.com', title: 'Facebook 2009', year: '2009' },
  { url: 'http://www.twitter2009.com', title: 'Twitter 2009', year: '2009' },
  { url: 'http://portal.metro2012.com', title: 'Metro News 2012', year: '2012' },
  { url: 'https://edge.bing.modern', title: 'Edge New Tab', year: '2025' },
  { url: 'about:offline', title: 'Classic 404 / Offline', year: 'IE6' },
];

export const RetroWebsiteViewport: React.FC<{
  url: string;
  onNavigate: (url: string) => void;
  userName: string;
  vfsCount: number;
}> = ({ url, onNavigate, userName, vfsCount }) => {
  const [googleQuery, setGoogleQuery] = useState('');
  const [luckyNote, setLuckyNote] = useState<string | null>(null);
  const [guestbook, setGuestbook] = useState([
    { author: 'CyberSurfer97', msg: 'Awesome GeoCities homepage!! 800x600 rules!' },
    { author: 'Win98Wizard', msg: 'Greetings from 56k USRobotics Dial-Up!' },
  ]);
  const [gbAuthor, setGbAuthor] = useState('');
  const [gbText, setGbText] = useState('');
  const [openedMail, setOpenedMail] = useState(0);
  const [ytStars, setYtStars] = useState(5);
  const [ytComments, setYtComments] = useState([
    { u: 'AeroFan2009', t: '5 stars!! Windows 7 Aero Glass looks unbelievable!!' },
    { u: 'XPForever', t: 'Who is watching this in Internet Explorer 8 right now?' },
  ]);
  const [ytDraft, setYtDraft] = useState('');
  const [pokes, setPokes] = useState(3);
  const [showWhale, setShowWhale] = useState(false);

  const lower = url.toLowerCase();

  // 1993 CERN First Web Page
  if (lower.includes('cern')) {
    return (
      <div className="p-5 bg-white text-black font-serif text-sm space-y-3 min-h-full select-text">
        <h1 className="text-2xl font-bold">World Wide Web (1993 Tribute)</h1>
        <p>
          The WorldWideWeb (W3) is a wide-area{' '}
          <button type="button" onClick={() => onNavigate('http://www.yahoo1998.com')} className="text-blue-700 underline cursor-pointer">
            hypermedia
          </button>{' '}
          information retrieval initiative aiming to give universal access to a large universe of documents.
        </p>
        <ul className="list-disc pl-6 space-y-1">
          <li>
            <button type="button" onClick={() => onNavigate('http://www.yahoo1998.com')} className="text-blue-700 underline cursor-pointer">
              1998 Directory Portal (Yahoo! Tribute)
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('http://www.geocities1997.com')} className="text-blue-700 underline cursor-pointer">
              1997 GeoCities Personal Pages
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('http://en.wikipedia2004.org')} className="text-blue-700 underline cursor-pointer">
              Online Encyclopedia
            </button>
          </li>
        </ul>
      </div>
    );
  }

  // 1998 Yahoo! Directory
  if (lower.includes('yahoo1998')) {
    return (
      <div className="p-4 bg-white text-black font-serif text-xs min-h-full space-y-3 select-text">
        <div className="text-center border-b border-neutral-300 pb-3">
          <div className="text-3xl font-black text-red-700 tracking-tight">YAHOO!</div>
          <div className="text-[11px] text-neutral-600">Web Directory • 1998 Edition</div>
          <div className="mt-2 flex justify-center gap-1.5">
            <input
              placeholder="Search the 1998 Web..."
              className="px-2 py-1 border border-neutral-500 w-56 text-xs"
            />
            <button
              type="button"
              onClick={() => onNavigate('http://www.altavista1998.com')}
              className="px-2.5 py-1 bg-[#E5E5E5] border border-neutral-500 font-sans cursor-pointer"
            >
              Search
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
          {[
            { cat: 'Arts & Culture', links: [['GeoCities 1997', 'http://www.geocities1997.com'], ['90s Guestbooks', 'http://www.geocities1997.com']] },
            { cat: 'Computers', links: [['Windows 98 Hub', 'http://www.msn1999.com'], ['CERN Hypertext', 'http://info.cern.ch']] },
            { cat: 'Search & Web', links: [['AltaVista 1998', 'http://www.altavista1998.com'], ['Google Beta', 'http://www.google2003.com']] },
            { cat: 'Entertainment', links: [['Miniclip Games', 'http://www.miniclip2004.com'], ['YouTube 2009', 'http://www.youtube2009.com']] },
          ].map((col) => (
            <div key={col.cat} className="space-y-1">
              <div className="font-bold text-sm text-purple-900 underline">{col.cat}</div>
              {col.links.map(([label, dest]) => (
                <div key={label}>
                  <button
                    type="button"
                    onClick={() => onNavigate(dest)}
                    className="text-blue-700 underline cursor-pointer text-left"
                  >
                    {label}
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 1999 MSN Classic Portal
  if (lower.includes('msn1999')) {
    return (
      <div className="p-4 bg-[#F4F7FC] text-black text-xs min-h-full space-y-3">
        <div className="p-3 bg-[#003399] text-white flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-base">
            <span>MSN</span>
            <span>MSN.com</span>
          </div>
          <span className="text-[11px] opacity-80">1999 Classic Portal</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 bg-white border border-[#9DB5D9] space-y-1.5">
            <div className="font-bold text-[#003399]">Top Headlines — 1999</div>
            <p>• Y2K Bug Readiness: Check your CMOS BIOS clock before midnight!</p>
            <p>• 56k Modems hit record popularity across home PCs.</p>
            <p>• Shared VFS documents preserved across eras: <b>{vfsCount} items</b>.</p>
          </div>
          <div className="p-3 bg-white border border-[#9DB5D9] space-y-1.5">
            <div className="font-bold text-[#003399]">Quick Jumps</div>
            <button type="button" onClick={() => onNavigate('http://mail.hotmail2004.com')} className="block text-blue-700 underline cursor-pointer">
              Check MSN Hotmail Inbox
            </button>
            <button type="button" onClick={() => onNavigate('http://www.geocities1997.com')} className="block text-blue-700 underline cursor-pointer">
              Visit GeoCities Personal Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 1997 GeoCities Retro Homepage
  if (lower.includes('geocities1997')) {
    return (
      <div
        className="p-4 text-white text-xs min-h-full space-y-4 select-text"
        style={{
          background:
            'radial-gradient(white 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(180deg, #000033, #090328)',
        }}
      >
        <div className="text-center space-y-1">
          <div className="text-xl font-black text-yellow-300 tracking-wide">
            *** WELCOME TO MY 1997 CYBERSPACE HOMEPAGE ***
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-400 text-black font-bold border-2 border-black text-[11px]">
            <span>[ UNDER CONSTRUCTION SINCE 1997 ]</span>
          </div>
        </div>

        {/* Rainbow divider */}
        <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-yellow-400 via-green-400 to-blue-500" />

        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="px-3 py-1.5 bg-black border-2 border-emerald-400 font-mono text-emerald-400">
            VISITOR COUNTER: <span className="font-bold">004,892</span>
          </div>
          <div className="px-3 py-1.5 bg-blue-900/70 border border-cyan-400 flex items-center gap-2">
            <span className="inline-block animate-spin text-yellow-300 font-bold">@</span>
            <span>Webmaster: {userName}</span>
          </div>
        </div>

        {/* Guestbook */}
        <div className="max-w-lg mx-auto bg-black/70 border border-cyan-400 p-3 space-y-2">
          <div className="font-bold text-cyan-300">Sign My Retro Guestbook:</div>
          {guestbook.map((g, i) => (
            <div key={i} className="text-[11px] border-b border-white/15 pb-1">
              <span className="text-yellow-300 font-bold">{g.author}: </span>
              <span>{g.msg}</span>
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!gbText.trim()) return;
              setGuestbook((prev) => [
                { author: gbAuthor.trim() || userName, msg: gbText.trim() },
                ...prev,
              ]);
              setGbText('');
            }}
            className="flex gap-1.5 pt-1"
          >
            <input
              value={gbAuthor}
              onChange={(e) => setGbAuthor(e.target.value)}
              placeholder="Name"
              className="w-24 px-1.5 py-1 bg-white text-black text-[11px]"
            />
            <input
              value={gbText}
              onChange={(e) => setGbText(e.target.value)}
              placeholder="Leave a 1997 note..."
              className="flex-1 px-1.5 py-1 bg-white text-black text-[11px]"
            />
            <button type="submit" className="px-2.5 py-1 bg-cyan-400 text-black font-bold cursor-pointer">
              Sign!
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 1998 AltaVista
  if (lower.includes('altavista')) {
    return (
      <div className="p-5 bg-white text-black font-sans text-xs min-h-full space-y-4">
        <div className="border-b-2 border-[#FF6600] pb-2 flex items-center justify-between">
          <span className="text-xl font-black text-[#003399]">
            Alta<span className="text-[#FF6600]">Vista</span>
          </span>
          <span className="text-neutral-500">1998 Search Engine</span>
        </div>
        <div className="space-y-2">
          <p className="font-semibold">Featured 1990s Pages:</p>
          <button type="button" onClick={() => onNavigate('http://www.yahoo1998.com')} className="block text-blue-700 underline cursor-pointer">
            Yahoo! 1998 Directory
          </button>
          <button type="button" onClick={() => onNavigate('http://www.geocities1997.com')} className="block text-blue-700 underline cursor-pointer">
            GeoCities 1997 Homepage
          </button>
        </div>
      </div>
    );
  }

  // 2003 Google Minimalist Search
  if (lower.includes('google2003')) {
    return (
      <div className="p-6 bg-white text-black font-sans text-xs min-h-full flex flex-col items-center justify-center gap-4">
        <div className="text-4xl font-serif font-bold tracking-tight select-none">
          <span className="text-[#1645C0]">G</span>
          <span className="text-[#D62D20]">o</span>
          <span className="text-[#FFA700]">o</span>
          <span className="text-[#1645C0]">g</span>
          <span className="text-[#008744]">l</span>
          <span className="text-[#D62D20]">e</span>
        </div>
        <div className="text-[11px] text-neutral-500 -mt-3">2003 Classic Edition</div>
        <input
          value={googleQuery}
          onChange={(e) => setGoogleQuery(e.target.value)}
          placeholder="Search 3,307,998,701 web pages..."
          className="w-80 max-w-full px-3 py-1.5 border border-neutral-400 text-xs outline-none select-text"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setLuckyNote(`Showing classic 2003 results for "${googleQuery || 'Windows XP'}": Visit Wikipedia or MySpace!`)}
            className="px-3 py-1 bg-[#F2F2F2] border border-neutral-400 text-xs cursor-pointer hover:border-neutral-600"
          >
            Google Search
          </button>
          <button
            type="button"
            onClick={() =>
              setLuckyNote("I’m Feeling Lucky! Fun fact: Windows XP’s iconic Bliss hill was photographed unedited in Sonoma County!")
            }
            className="px-3 py-1 bg-[#F2F2F2] border border-neutral-400 text-xs cursor-pointer hover:border-neutral-600"
          >
            I&apos;m Feeling Lucky
          </button>
        </div>
        {luckyNote && (
          <div className="max-w-md p-2.5 bg-[#FFF9C4] border border-amber-400 text-[11px] text-center">
            {luckyNote}
          </div>
        )}
        <div className="flex flex-wrap gap-3 pt-2 text-[11px]">
          <button type="button" onClick={() => onNavigate('http://mail.hotmail2004.com')} className="text-blue-700 underline cursor-pointer">Hotmail 2004</button>
          <button type="button" onClick={() => onNavigate('http://www.myspace2005.com')} className="text-blue-700 underline cursor-pointer">MySpace 2005</button>
          <button type="button" onClick={() => onNavigate('http://en.wikipedia2004.org')} className="text-blue-700 underline cursor-pointer">Wikipedia 2004</button>
          <button type="button" onClick={() => onNavigate('http://www.miniclip2004.com')} className="text-blue-700 underline cursor-pointer">Miniclip 2004</button>
        </div>
      </div>
    );
  }

  // 2004 MSN Hotmail
  if (lower.includes('hotmail')) {
    const mails = [
      { from: 'MSN Team', sub: 'Welcome to 2 MB Free Storage!', body: 'Enjoy your brand new Hotmail inbox! Delete old chain emails if your 2 MB quota fills up.' },
      { from: 'Chain_Forward_2004', sub: 'FW: FW: Send this to 10 friends tonight!!', body: 'If you forward this message, your 56k modem speed increases by 2 kbps! Just kidding :)' },
      { from: 'Tom@myspace', sub: 'Thanks for adding me on MySpace!', body: 'You are in my Top 8 friends list!' },
    ];
    return (
      <div className="bg-[#EEF3FB] text-black text-xs min-h-full p-3 space-y-2">
        <div className="p-2 bg-[#336699] text-white font-bold flex justify-between">
          <span>MSN Hotmail — Inbox (3)</span>
          <span>Storage: 0.4 / 2.0 MB</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="bg-white border border-neutral-300 divide-y">
            {mails.map((m, i) => (
              <button
                key={m.sub}
                type="button"
                onClick={() => setOpenedMail(i)}
                className={`w-full text-left p-2 cursor-pointer ${
                  openedMail === i ? 'bg-[#D6E4F7] font-bold' : 'hover:bg-neutral-100'
                }`}
              >
                <div className="text-[11px] text-[#003399]">{m.from}</div>
                <div className="truncate">{m.sub}</div>
              </button>
            ))}
          </div>
          <div className="bg-white border border-neutral-300 p-3 space-y-1.5">
            <div className="font-bold text-sm">{mails[openedMail].sub}</div>
            <div className="text-[11px] text-neutral-500">From: {mails[openedMail].from}</div>
            <p className="pt-2 leading-relaxed">{mails[openedMail].body}</p>
          </div>
        </div>
      </div>
    );
  }

  // 2005 MySpace Profile
  if (lower.includes('myspace')) {
    return (
      <div className="p-4 bg-[#E5E5E5] text-black text-xs min-h-full space-y-3">
        <div className="bg-[#003399] text-white px-3 py-1.5 font-bold flex justify-between">
          <span>MySpace.com • A Place for Friends</span>
          <span>2005 Profile</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white border border-[#6699CC] p-3 space-y-2">
            <div className="font-bold text-sm">{userName}</div>
            <div className="w-20 h-20 bg-[#D6E4F7] border border-[#6699CC] flex items-center justify-center text-3xl">
              B-)
            </div>
            <div className="p-1.5 bg-neutral-900 text-emerald-400 font-mono text-[10px]">
              ▶ Profile Song: 2005 Synth Mix
            </div>
          </div>
          <div className="sm:col-span-2 bg-white border border-[#FF9933] p-3 space-y-2">
            <div className="bg-[#FFCC99] text-[#FF6600] font-bold px-2 py-0.5">
              {userName}&apos;s Top 8 Friends
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-[10.5px]">
              {['Tom', 'Rover', 'Clippy', 'Merlin', 'Win98', 'Aero7', 'XP_Luna', 'DOS_1'].map((f) => (
                <div key={f} className="p-1.5 bg-[#F4F7FC] border border-neutral-300">
                  <div className="text-xs font-mono font-bold">[U]</div>
                  <div className="font-semibold text-[#003399] truncate">{f}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2004 Wikipedia
  if (lower.includes('wikipedia')) {
    return (
      <div className="p-4 bg-white text-black text-xs min-h-full space-y-2 select-text">
        <h1 className="text-xl font-serif border-b border-neutral-300 pb-1">
          History of Microsoft Windows (2004 Archive)
        </h1>
        <p className="leading-relaxed">
          From the 16-bit MS-DOS Executive environment of 1985 to Windows 95&apos;s iconic Start button and Windows XP&apos;s Luna desktop, personal computing transformed dramatically across the late 20th century.
        </p>
        <p className="text-[11px] text-neutral-600">
          See also:{' '}
          <button type="button" onClick={() => onNavigate('http://info.cern.ch')} className="text-blue-700 underline cursor-pointer">CERN 1993</button>
          {' · '}
          <button type="button" onClick={() => onNavigate('http://www.youtube2009.com')} className="text-blue-700 underline cursor-pointer">YouTube 2009</button>
        </p>
      </div>
    );
  }

  // 2004 Miniclip
  if (lower.includes('miniclip')) {
    return (
      <div className="p-4 bg-[#1B3A6B] text-white text-xs min-h-full space-y-3">
        <div className="text-xl font-black text-yellow-300">MINICLIP (2004 Flash Portal)</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {['Minesweeper Classic', 'Heli Attack 2', 'Space Pinball 3D', 'Paint Studio', 'Bush Shootout', '8 Ball Pool'].map((g) => (
            <div key={g} className="p-2.5 bg-white text-slate-900 rounded font-bold text-center border-2 border-yellow-400">
              [G] {g}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2009 YouTube
  if (lower.includes('youtube')) {
    return (
      <div className="p-4 bg-[#F6F6F6] text-black text-xs min-h-full space-y-3 select-text">
        <div className="flex items-center justify-between border-b border-neutral-300 pb-2">
          <div className="flex items-center gap-2">
            <span className="font-black text-lg">
              You<span className="bg-red-600 text-white px-1 rounded">Tube</span>
            </span>
            <span className="text-[10px] text-neutral-500">Broadcast Yourself™ (2009)</span>
          </div>
          <div className="flex gap-2 text-[11px]">
            <button type="button" onClick={() => onNavigate('http://www.facebook2009.com')} className="text-blue-700 underline cursor-pointer">Facebook 2009</button>
            <button type="button" onClick={() => onNavigate('http://www.twitter2009.com')} className="text-blue-700 underline cursor-pointer">Twitter 2009</button>
          </div>
        </div>

        <div className="bg-black text-white rounded h-40 flex flex-col items-center justify-center gap-2 border border-neutral-400">
          <div className="text-3xl">▶</div>
          <div className="font-semibold text-xs">Windows 7 Aero Glass Official Demo (480p HQ)</div>
          <div className="w-64 h-1.5 bg-neutral-700 rounded overflow-hidden">
            <div className="w-2/3 h-full bg-red-600" />
          </div>
        </div>

        {/* Classic 5-Star Rating */}
        <div className="flex items-center justify-between bg-white p-2.5 border border-neutral-300">
          <div className="flex items-center gap-1">
            <span className="font-bold mr-1">Rate this video:</span>
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setYtStars(s)}
                className={`text-base cursor-pointer ${s <= ytStars ? 'text-amber-400' : 'text-neutral-300'}`}
              >
                *
              </button>
            ))}
            <span className="ml-1 text-[11px] text-neutral-600">({ytStars}/5 stars)</span>
          </div>
          <span className="text-neutral-500">Views: 1,402,891</span>
        </div>

        {/* Comments */}
        <div className="bg-white p-3 border border-neutral-300 space-y-2">
          <div className="font-bold">Text Comments ({ytComments.length})</div>
          {ytComments.map((c, i) => (
            <div key={i} className="text-[11px] border-t pt-1">
              <span className="font-bold text-blue-700">{c.u}: </span>
              <span>{c.t}</span>
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ytDraft.trim()) return;
              setYtComments((p) => [{ u: userName, t: ytDraft.trim() }, ...p]);
              setYtDraft('');
            }}
            className="flex gap-1.5 pt-1"
          >
            <input
              value={ytDraft}
              onChange={(e) => setYtDraft(e.target.value)}
              placeholder="Post a 2009 comment..."
              className="flex-1 px-2 py-1 border border-neutral-400"
            />
            <button type="submit" className="px-3 py-1 bg-[#E5E5E5] border border-neutral-400 cursor-pointer">
              Post
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2009 Facebook
  if (lower.includes('facebook')) {
    return (
      <div className="bg-[#E9EBEE] text-black text-xs min-h-full space-y-3">
        <div className="bg-[#3B5998] text-white px-4 py-2 font-bold flex items-center justify-between">
          <span className="text-base">facebook (2009)</span>
          <button
            type="button"
            onClick={() => setPokes((p) => p + 1)}
            className="px-2.5 py-1 bg-[#5B74A8] border border-white/40 text-xs cursor-pointer"
          >
            Poke ({pokes})
          </button>
        </div>
        <div className="p-3 space-y-2 max-w-lg mx-auto">
          <div className="bg-white p-3 border border-[#D8DFEA]">
            <div className="font-bold text-[#3B5998]">{userName} is exploring Windows Evolution Simulator</div>
            <p className="text-neutral-600 mt-1">Just tried Aero Peek &amp; Aero Shake in Windows 7!</p>
          </div>
          <div className="bg-white p-3 border border-[#D8DFEA]">
            <div className="font-bold text-[#3B5998]">You have been poked {pokes} times!</div>
            <p className="text-neutral-600 mt-1">Classic 2009 News Feed wall.</p>
          </div>
        </div>
      </div>
    );
  }

  // 2009 Twitter + Fail Whale
  if (lower.includes('twitter')) {
    return (
      <div className="bg-[#C0DEED] text-black text-xs min-h-full p-4 space-y-3">
        <div className="max-w-lg mx-auto bg-white p-4 border border-[#8EC1DA] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold text-[#00ACEE]">twitter (2009)</span>
            <button
              type="button"
              onClick={() => setShowWhale((w) => !w)}
              className="px-2.5 py-1 bg-[#00ACEE] text-white font-semibold cursor-pointer rounded"
            >
              {showWhale ? 'Back to Feed' : 'Simulate Fail Whale'}
            </button>
          </div>
          {showWhale ? (
            <div className="p-5 bg-[#E0F4FF] border border-[#8EC1DA] text-center space-y-2 rounded">
              <div className="text-xl font-mono font-bold">[ FAIL WHALE ]</div>
              <div className="font-bold text-sm text-[#005A8D]">Twitter is over capacity!</div>
              <div className="text-[11px] text-neutral-600">Too many tweets! Classic 2009 Fail Whale holding tight.</div>
            </div>
          ) : (
            <div className="space-y-2 divide-y">
              <div className="pt-2">
                <b>@Win7User:</b> Swirling light orbs boot screen is pure magic!
              </div>
              <div className="pt-2">
                <b>@TimeTraveler:</b> Shared files count in VFS: {vfsCount}.
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2012 Metro Tile Portal
  if (lower.includes('metro2012')) {
    return (
      <div className="p-5 bg-[#004E64] text-white text-xs min-h-full space-y-3">
        <div className="text-2xl font-light">2012 Metro Start News Portal</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {[
            { t: 'Yahoo! 1998', c: '#D97706', u: 'http://www.yahoo1998.com' },
            { t: 'Google 2003', c: '#0284C7', u: 'http://www.google2003.com' },
            { t: 'YouTube 2009', c: '#DC2626', u: 'http://www.youtube2009.com' },
            { t: 'Facebook 2009', c: '#2563EB', u: 'http://www.facebook2009.com' },
            { t: 'GeoCities 1997', c: '#7C3AED', u: 'http://www.geocities1997.com' },
            { t: 'CERN 1993', c: '#059669', u: 'http://info.cern.ch' },
          ].map((tile) => (
            <button
              key={tile.t}
              type="button"
              onClick={() => onNavigate(tile.u)}
              style={{ background: tile.c }}
              className="p-4 text-left font-semibold text-sm hover:brightness-110 cursor-pointer"
            >
              {tile.t}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Classic IE 6 404 Offline
  if (lower.includes('offline')) {
    return (
      <div className="p-6 bg-white text-black font-sans text-xs min-h-full space-y-3">
        <div className="text-lg font-bold text-[#003399]">[!] The page cannot be displayed</div>
        <p>The page you are looking for is currently unavailable. The Web site might be experiencing technical difficulties, or check your 56k dial-up modem connection.</p>
        <ul className="list-disc pl-5 text-neutral-700 space-y-1">
          <li>Click the Refresh button, or try again later.</li>
          <li>Jump to a working archive site in the Web Time Machine below:</li>
        </ul>
        <button type="button" onClick={() => onNavigate('http://www.google2003.com')} className="text-blue-700 underline cursor-pointer">
          Return to Google 2003
        </button>
      </div>
    );
  }

  // Modern Edge / Web Time Machine Dashboard
  return (
    <div className="p-5 bg-gradient-to-br from-slate-900 via-[#0F172A] to-[#1E1B4B] text-white text-xs min-h-full space-y-4">
      <div className="text-center space-y-1">
        <div className="text-xl font-bold tracking-tight">Microsoft Edge • Web Time Machine</div>
        <p className="text-slate-300 text-[11px]">
          Jump straight back to any historic 1993–2012 website tribute right from this browser:
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-w-3xl mx-auto">
        {RETRO_SITES.filter((s) => s.url !== 'https://edge.bing.modern').map((s) => (
          <button
            key={s.url}
            type="button"
            onClick={() => onNavigate(s.url)}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-sky-500/25 border border-white/15 text-left cursor-pointer transition-colors"
          >
            <div className="text-[10px] text-sky-300 font-mono">{s.year}</div>
            <div className="font-semibold truncate">{s.title}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
