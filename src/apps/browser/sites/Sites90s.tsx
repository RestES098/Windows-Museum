import React, { useState } from 'react';
import type { SiteViewportProps } from '../types';

export const Cern1991Site: React.FC<SiteViewportProps> = ({ onNavigate, visitedUrls }) => {
  const [subpage, setSubpage] = useState<'main' | 'what' | 'help' | 'software' | 'history'>('main');
  const linkColor = (target: string) =>
    visitedUrls.some((u) => u.includes(target)) ? '#551A8B' : '#0000EE';

  return (
    <div className="p-6 bg-white text-black font-serif text-sm min-h-full space-y-3 select-text max-w-2xl">
      <div className="flex items-center justify-between border-b border-black pb-2">
        <h1 className="text-2xl font-bold">World Wide Web (info.cern.ch — 1991)</h1>
        {subpage !== 'main' && (
          <button
            type="button"
            onClick={() => setSubpage('main')}
            className="underline cursor-pointer"
            style={{ color: '#0000EE' }}
          >
            [Back to Top]
          </button>
        )}
      </div>

      {subpage === 'main' && (
        <>
          <p className="leading-relaxed">
            The WorldWideWeb (W3) is a wide-area{' '}
            <button
              type="button"
              onClick={() => setSubpage('what')}
              className="underline cursor-pointer"
              style={{ color: '#0000EE' }}
            >
              hypermedia
            </button>{' '}
            information retrieval initiative aiming to give universal access to a large universe of documents.
          </p>
          <p className="leading-relaxed">
            Everything there is online about W3 is linked directly or indirectly to this document, including an{' '}
            <button
              type="button"
              onClick={() => setSubpage('history')}
              className="underline cursor-pointer"
              style={{ color: '#0000EE' }}
            >
              executive summary
            </button>{' '}
            of the project, Mailing lists, Policy, and Frequently Asked Questions.
          </p>
          <dl className="space-y-1.5 pl-4">
            <dt>
              <button
                type="button"
                onClick={() => setSubpage('what')}
                className="underline cursor-pointer font-bold"
                style={{ color: '#0000EE' }}
              >
                What&apos;s out there?
              </button>
            </dt>
            <dd className="pl-6">Pointers to the world&apos;s online information, subjects, W3 servers, etc.</dd>

            <dt>
              <button
                type="button"
                onClick={() => setSubpage('help')}
                className="underline cursor-pointer font-bold"
                style={{ color: '#0000EE' }}
              >
                Help
              </button>
            </dt>
            <dd className="pl-6">On the browser you are using (Mosaic / Netscape).</dd>

            <dt>
              <button
                type="button"
                onClick={() => setSubpage('software')}
                className="underline cursor-pointer font-bold"
                style={{ color: '#0000EE' }}
              >
                Software Products
              </button>
            </dt>
            <dd className="pl-6">A list of W3 project components and their current state.</dd>

            <dt>
              <button
                type="button"
                onClick={() => setSubpage('history')}
                className="underline cursor-pointer font-bold"
                style={{ color: '#0000EE' }}
              >
                History
              </button>
            </dt>
            <dd className="pl-6">Dates back to 1989 at CERN, Geneva.</dd>
          </dl>

          <hr className="border-neutral-400 my-4" />
          <div className="space-y-1">
            <div className="font-bold">Jump Forward in Time:</div>
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('http://home.netscape.com')}
                className="underline cursor-pointer"
                style={{ color: linkColor('netscape') }}
              >
                Netscape Welcome (1994)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('http://www.yahoo.com')}
                className="underline cursor-pointer"
                style={{ color: linkColor('yahoo') }}
              >
                Yahoo! Directory (1998)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('http://en.wikipedia.org')}
                className="underline cursor-pointer"
                style={{ color: linkColor('wikipedia') }}
              >
                Wikipedia (2004)
              </button>
            </div>
          </div>
        </>
      )}

      {subpage === 'what' && (
        <div className="space-y-2">
          <h2 className="text-lg font-bold">Subjects &amp; Servers (1991)</h2>
          <p>WorldWideWeb servers in 1991 include CERN Physics, SLAC Stanford, and early academic hypertext libraries.</p>
        </div>
      )}
      {subpage === 'help' && (
        <div className="space-y-2">
          <h2 className="text-lg font-bold">Browser Help</h2>
          <p>Click any blue underlined hypertext phrase to follow its link. Visited links turn purple (#551A8B).</p>
        </div>
      )}
      {subpage === 'software' && (
        <div className="space-y-2">
          <h2 className="text-lg font-bold">W3 Software Components</h2>
          <p>Line Mode Browser, NeXT WorldWideWeb Editor, libwww, and NCSA Mosaic for Windows 3.1.</p>
        </div>
      )}
      {subpage === 'history' && (
        <div className="space-y-2">
          <h2 className="text-lg font-bold">Origins of the Web (1989–1991)</h2>
          <p>Proposed at CERN in March 1989; first website went live to the public in August 1991 with zero images or CSS.</p>
        </div>
      )}
    </div>
  );
};

export const Netscape1994Site: React.FC<SiteViewportProps> = ({ onNavigate }) => {
  return (
    <div className="p-6 bg-[#C0C0C0] text-black font-serif text-sm min-h-full space-y-4 select-text">
      <div className="border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] p-4 bg-[#DFDFDF] text-center">
        <h1 className="text-2xl font-bold tracking-tight">Welcome to Netscape Navigator (1994)</h1>
        <p className="text-xs italic text-neutral-700 mt-1">Exploring the Information Superhighway</p>
      </div>

      <hr className="border-t-2 border-[#808080] border-b border-white" />

      <div className="flex flex-wrap justify-center gap-2 font-sans text-xs">
        {[
          { label: "What's New!", url: 'http://www.yahoo.com' },
          { label: "What's Cool!", url: 'http://www.geocities.com/SiliconValley/98' },
          { label: 'Net Search', url: 'http://www.altavista.com' },
          { label: 'Net Directory', url: 'http://info.cern.ch' },
        ].map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={() => onNavigate(btn.url)}
            className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-bold cursor-pointer hover:bg-white"
          >
            {btn.label}
          </button>
        ))}
      </div>

      <hr className="border-t-2 border-[#808080] border-b border-white" />

      <div className="space-y-2 max-w-xl mx-auto">
        <h2 className="font-bold text-base">Early Web Directory (1994)</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>
            <button type="button" onClick={() => onNavigate('http://info.cern.ch')} className="text-[#0000EE] underline cursor-pointer">
              CERN WorldWideWeb Virtual Library
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('http://www.yahoo.com')} className="text-[#0000EE] underline cursor-pointer">
              Jerry &amp; David&apos;s Guide to the World Wide Web (Yahoo!)
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('http://www.geocities.com/SiliconValley/98')} className="text-[#0000EE] underline cursor-pointer">
              SiliconValley Personal Web Pages
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
};

const YAHOO_CATEGORIES: Array<{ title: string; subs: string[]; url: string }> = [
  { title: 'Arts & Humanities', subs: ['Photography', 'History', 'Literature'], url: 'http://www.geocities.com/SiliconValley/98' },
  { title: 'Business & Economy', subs: ['Companies', 'Finance', 'Jobs'], url: 'http://www.msn.com' },
  { title: 'Computers & Internet', subs: ['Windows 98', 'Software', 'WWW'], url: 'http://info.cern.ch' },
  { title: 'Education', subs: ['Colleges', 'Tech Labs', 'K-12'], url: 'http://en.wikipedia.org' },
  { title: 'Entertainment', subs: ['Music', 'Movies', 'Cool Links'], url: 'http://www.youtube.com' },
  { title: 'Government', subs: ['Agencies', 'Law', 'Military'], url: 'http://info.cern.ch' },
  { title: 'Health', subs: ['Medicine', 'Fitness', 'Nutrition'], url: 'http://en.wikipedia.org' },
  { title: 'News & Media', subs: ['Newspapers', 'TV', 'Weather'], url: 'http://www.msn.com' },
  { title: 'Recreation & Sports', subs: ['Games', 'Minesweeper', 'Travel'], url: 'http://www.miniclip.com' },
  { title: 'Reference', subs: ['Dictionaries', 'Libraries', 'Maps'], url: 'http://en.wikipedia.org' },
  { title: 'Regional', subs: ['Countries', 'US States', 'Cities'], url: 'http://www.yahoo.com' },
  { title: 'Science', subs: ['CS', 'Engineering', 'Space'], url: 'http://info.cern.ch' },
  { title: 'Social Science', subs: ['Economics', 'History', 'Psychology'], url: 'http://en.wikipedia.org' },
  { title: 'Society & Culture', subs: ['People', 'Cyberculture', 'Religion'], url: 'http://www.geocities.com/SiliconValley/98' },
];

export const Yahoo1998Site: React.FC<SiteViewportProps> = ({ onNavigate }) => {
  const [query, setQuery] = useState('');
  const [searchNotice, setSearchNotice] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setSearchNotice('Type a keyword (e.g. "geocities", "google", "winamp") or browse any category below!');
      return;
    }
    const q = query.toLowerCase();
    if (q.includes('geo') || q.includes('98')) onNavigate('http://www.geocities.com/SiliconValley/98');
    else if (q.includes('google')) onNavigate('http://www.google.com');
    else if (q.includes('game')) onNavigate('http://www.miniclip.com');
    else setSearchNotice(`Yahoo! Directory matches for "${query}": Found 14 relevant categories.`);
  };

  return (
    <div className="p-4 bg-white text-black font-serif text-xs min-h-full space-y-3 select-text">
      {/* Header + Tiny Icon Strip */}
      <div className="text-center space-y-1.5 border-b border-neutral-300 pb-3">
        <div className="flex items-center justify-center gap-3 text-[10px] font-sans">
          {[
            ['New', 'http://www.msn.com'],
            ['Cool', 'http://www.geocities.com/SiliconValley/98'],
            ['Mail', 'http://www.hotmail.com'],
            ['My', 'http://www.myspace.com/tom'],
            ["Today's News", 'http://www.msn.com'],
          ].map(([label, dest]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(dest)}
              className="px-2 py-0.5 bg-[#EFEFEF] border border-neutral-400 cursor-pointer hover:bg-amber-100"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="text-4xl font-black text-[#CC0000] tracking-tight">YAHOO!</div>

        <form onSubmit={handleSearch} className="flex justify-center gap-1.5 pt-1 font-sans">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the 1998 Yahoo! Directory..."
            className="w-64 px-2 py-1 border border-neutral-500 text-xs"
          />
          <button type="submit" className="px-3 py-1 bg-[#E5E5E5] border border-neutral-600 font-bold cursor-pointer">
            Search
          </button>
        </form>
        {searchNotice && <div className="text-[11px] text-purple-900 font-sans pt-1">{searchNotice}</div>}
      </div>

      {/* Main 2-Column 14-Category Directory + Right In the News Box */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
        <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5">
          {YAHOO_CATEGORIES.map((cat) => (
            <div key={cat.title}>
              <button
                type="button"
                onClick={() => onNavigate(cat.url)}
                className="font-bold text-sm text-[#0000CC] underline cursor-pointer text-left"
              >
                {cat.title}
              </button>
              <div className="text-[11px] text-neutral-700 font-sans">
                {cat.subs.join(', ')}...
              </div>
            </div>
          ))}
        </div>

        <aside className="bg-[#FFFFE5] border border-[#CCCC99] p-2.5 space-y-2 self-start font-sans text-[11px]">
          <div className="font-bold text-[#990000] border-b border-[#CCCC99] pb-1">In the News (1998)</div>
          <ul className="list-disc pl-4 space-y-1.5">
            <li><b>Windows 98 Launch:</b> USB &amp; IE 5.0 excite home PC builders.</li>
            <li><b>Y2K Readiness:</b> Check your BIOS before Dec 31, 1999!</li>
            <li><b>56k Modem Boom:</b> Faster downloads on phone lines.</li>
          </ul>
          <button
            type="button"
            onClick={() => onNavigate('http://www.geocities.com/SiliconValley/98')}
            className="w-full py-1 bg-[#FFE680] border border-amber-600 font-bold cursor-pointer"
          >
            * Cool Site of the Day
          </button>
        </aside>
      </div>
    </div>
  );
};

export const GeoCities1998Site: React.FC<SiteViewportProps> = ({ onNavigate, reloadSeed, userName }) => {
  const [guestbook, setGuestbook] = useState([
    { author: 'CyberSurfer98', msg: 'Wicked page!! Check out my WebRing too!!' },
    { author: 'ModemKing56k', msg: 'Took 14 seconds to load over 56k, totally worth it!' },
  ]);
  const [nameDraft, setNameDraft] = useState('');
  const [msgDraft, setMsgDraft] = useState('');

  const hits = 4892 + reloadSeed;

  const postEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgDraft.trim()) return;
    setGuestbook((prev) => [{ author: nameDraft.trim() || userName, msg: msgDraft.trim() }, ...prev]);
    setMsgDraft('');
  };

  return (
    <div
      className="p-4 text-white text-xs min-h-full space-y-4 select-text"
      style={{
        background:
          'radial-gradient(white 1px, transparent 1px) 0 0 / 26px 26px, linear-gradient(180deg, #000028, #0A0232)',
      }}
    >
      {/* Marquee-style Banner */}
      <div className="bg-[#000080] border-2 border-cyan-400 py-1.5 px-3 text-center overflow-hidden">
        <div className="font-black text-sm sm:text-base text-yellow-300 tracking-wide animate-pulse">
          *** WELCOME TO SILICONVALLEY/98 CYBERSPACE HOME PAGE ***
        </div>
      </div>

      {/* Animated Under Construction + Spinning @ + 800x600 Pixel Badge */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-yellow-400 text-black font-black border-2 border-black">
          <svg width="24" height="24" viewBox="0 0 24 24" className="animate-bounce">
            <polygon points="12,2 22,20 2,20" fill="#FACC15" stroke="#000" strokeWidth="2" />
            <rect x="11" y="8" width="2" height="6" fill="#000" />
            <rect x="11" y="16" width="2" height="2" fill="#000" />
          </svg>
          <span>UNDER CONSTRUCTION</span>
        </div>

        <div className="px-3 py-1.5 bg-blue-950 border border-cyan-400 flex items-center gap-2">
          <span className="inline-block animate-spin text-yellow-300 font-black text-base">@</span>
          <span>E-Mail Me!</span>
        </div>

        <div className="px-2.5 py-1 bg-[#C0C0C0] text-black border-2 border-white font-mono text-[10px] font-bold">
          Best Viewed in IE 5.0 at 800×600
        </div>
      </div>

      {/* Rainbow Divider */}
      <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-yellow-400 via-emerald-400 via-cyan-400 to-fuchsia-500" />

      {/* Green LED Visitor Counter */}
      <div className="text-center">
        <span className="inline-block px-4 py-1.5 bg-black border-2 border-emerald-400 font-mono text-emerald-400 text-sm tracking-widest">
          VISITOR #{String(hits).padStart(6, '0')}
        </span>
      </div>

      {/* Interactive Guestbook */}
      <div className="max-w-lg mx-auto bg-black/75 border-2 border-cyan-400 p-3.5 space-y-2.5">
        <div className="font-bold text-cyan-300 text-sm">Sign My 1998 Guestbook:</div>
        <div className="space-y-1.5 max-h-36 overflow-y-auto">
          {guestbook.map((g, i) => (
            <div key={i} className="border-b border-white/15 pb-1">
              <span className="text-yellow-300 font-bold">{g.author}: </span>
              <span className="text-slate-100">{g.msg}</span>
            </div>
          ))}
        </div>
        <form onSubmit={postEntry} className="flex flex-col sm:flex-row gap-1.5 pt-1">
          <input
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Your Handle"
            className="sm:w-28 px-2 py-1 bg-white text-black"
          />
          <input
            value={msgDraft}
            onChange={(e) => setMsgDraft(e.target.value)}
            placeholder="Write a 1998 greeting..."
            className="flex-1 px-2 py-1 bg-white text-black"
          />
          <button type="submit" className="px-3 py-1 bg-cyan-400 text-black font-bold cursor-pointer">
            Sign!
          </button>
        </form>
      </div>

      {/* WebRing Footer */}
      <div className="max-w-md mx-auto bg-[#001F3F] border border-yellow-400 p-2 text-center space-y-1">
        <div className="text-[11px] font-bold text-yellow-300">[ Retro Windows WebRing ]</div>
        <div className="flex justify-center gap-3 text-cyan-300 underline">
          <button type="button" onClick={() => onNavigate('http://www.yahoo.com')} className="cursor-pointer">&lt;&lt; Prev</button>
          <button type="button" onClick={() => onNavigate('http://www.altavista.com')} className="cursor-pointer">Random</button>
          <button type="button" onClick={() => onNavigate('http://www.msn.com')} className="cursor-pointer">Next &gt;&gt;</button>
        </div>
      </div>
    </div>
  );
};

export const Msn1999Site: React.FC<SiteViewportProps> = ({ onNavigate }) => (
  <div className="p-4 bg-[#EEF3FA] text-black text-xs min-h-full space-y-3 select-text">
    <div className="p-3 bg-gradient-to-r from-[#002E6E] to-[#007A78] text-white flex items-center justify-between">
      <div className="flex items-center gap-2">
        <svg width="24" height="24" viewBox="0 0 24 24">
          <ellipse cx="8" cy="9" rx="5" ry="6" fill="#38BDF8" />
          <ellipse cx="16" cy="9" rx="5" ry="6" fill="#FACC15" />
          <ellipse cx="8" cy="16" rx="4" ry="4" fill="#4ADE80" />
          <ellipse cx="16" cy="16" rx="4" ry="4" fill="#F97316" />
        </svg>
        <span className="text-lg font-black tracking-tight">MSN.com</span>
      </div>
      <span className="text-[11px] bg-yellow-300 text-black px-2 py-0.5 font-bold">1999 Portal</span>
    </div>

    <div className="p-2 bg-[#FFF2A6] border border-[#E5C100] flex items-center justify-between">
      <span className="font-bold text-[#002E6E]">Y2K Countdown: Computers checking 4-digit year compliance!</span>
      <button type="button" onClick={() => onNavigate('http://www.hotmail.com')} className="text-blue-700 underline font-bold cursor-pointer">
        Open Hotmail
      </button>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div className="p-3 bg-white border border-[#9DB5D9] space-y-1.5">
        <div className="font-bold text-[#003399] border-b pb-1">Hotmail &amp; Chat</div>
        <button type="button" onClick={() => onNavigate('http://www.hotmail.com')} className="block text-blue-700 underline cursor-pointer">Sign in to MSN Hotmail</button>
        <button type="button" onClick={() => onNavigate('http://www.yahoo.com')} className="block text-blue-700 underline cursor-pointer">Yahoo! 1998 Portal</button>
      </div>
      <div className="p-3 bg-white border border-[#9DB5D9] space-y-1.5">
        <div className="font-bold text-[#003399] border-b pb-1">Tech News</div>
        <p>• 56k Dial-Up hits peak adoption</p>
        <p>• CRT Monitors: Flat Trinitron arrives</p>
      </div>
      <div className="p-3 bg-white border border-[#9DB5D9] space-y-1.5">
        <div className="font-bold text-[#003399] border-b pb-1">Stocks &amp; Weather</div>
        <p>NASDAQ: 2,490 ▲ • Local: 72°F Sunny</p>
      </div>
    </div>
  </div>
);

export const AltaVista1998Site: React.FC<SiteViewportProps> = ({ onNavigate }) => {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<string[] | null>(null);

  return (
    <div className="p-5 bg-white text-black text-xs min-h-full space-y-4 select-text">
      <div className="border-b-4 border-[#FF6600] pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg width="28" height="22" viewBox="0 0 28 22">
            <polygon points="2,20 11,4 19,20" fill="#003399" />
            <polygon points="12,20 20,7 27,20" fill="#FF6600" />
          </svg>
          <span className="text-2xl font-black text-[#003399]">
            Alta<span className="text-[#FF6600]">Vista</span>
          </span>
        </div>
        <span className="text-neutral-500 font-semibold">1998 Web Search</span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setResults([
            `Search results for "${q || 'windows 98'}" (1998 Index):`,
            'http://www.yahoo.com — Yahoo! Web Directory',
            'http://www.geocities.com/SiliconValley/98 — SiliconValley Fan Page',
            'http://info.cern.ch — CERN Hypertext Origin',
          ]);
        }}
        className="flex gap-2 max-w-lg"
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search AltaVista 1998..."
          className="flex-1 px-2.5 py-1 border border-neutral-500"
        />
        <button type="submit" className="px-3 py-1 bg-[#FF6600] text-white font-bold cursor-pointer">
          Search
        </button>
      </form>

      {results && (
        <div className="space-y-1.5">
          {results.map((r, i) => (
            <div key={i} className={i === 0 ? 'font-bold' : ''}>
              {i === 0 ? (
                r
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate(r.split(' ')[0])}
                  className="text-blue-700 underline cursor-pointer"
                >
                  {r}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
