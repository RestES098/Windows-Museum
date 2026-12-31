import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ClassicSiteRenderProps } from '../browserTypes';
import { CLASSIC_SITES_CATALOG, getSiteMetaById } from '../classicWebRegistry';
import { playDownloadCompleteChime } from '../retroBrowserAudio';
import { saveFileToVfsDownloads } from '../RetroBrowserShell';
import type { AppId } from '../../kernel/types';
import {
  GOOGLE_2003_THUMBS,
  Ie6FlyingPaperSvg,
  PixelCatSvg,
  PixelDownloadArrowSvg,
  PixelEnvelopeClosedSvg,
  PixelEnvelopeOpenSvg,
  PixelMsnButterflySvg,
  PixelPaperclipSvg,
  PixelStarSvg,
} from './ClassicPixelArt';

/* ========================================================================= */
/* 1. GOOGLE (2003) — SEARCH, IMAGES, CACHED & 4 LIVE EASTER EGGS            */
/* ========================================================================= */

interface MuseumIndexEntry {
  title: string;
  url: string;
  snippet: string;
  size: string;
  keywords: string;
}

const GOOGLE_INDEX: MuseumIndexEntry[] = [
  ...CLASSIC_SITES_CATALOG.map((s) => ({
    title: s.title,
    url: s.url,
    snippet: s.descriptionEn,
    size: `${Math.round(s.approxBytesKB)}k`,
    keywords: `${s.title} ${s.titleFa} ${s.descriptionEn} ${s.descriptionFa} ${s.keywords.join(' ')}`.toLowerCase(),
  })),
  {
    title: 'Windows XP Bliss & Rover Search Companion (2001)',
    url: 'http://www.google.com/images',
    snippet: 'Explore Windows XP Luna Blue, Rover golden dog assistant, and classic IE6 toolbars inside the Museum.',
    size: '42k',
    keywords: 'xp windows bliss rover dog search companion luna blue olive silver 2001',
  },
  {
    title: 'Winamp 2.91 & Classic Shareware Downloads (2004)',
    url: 'http://www.download.com',
    snippet: 'Download Winamp, WinRAR 40-day trial, Yahoo! Messenger, and 3D Pipes screensaver.',
    size: '34k',
    keywords: 'winamp winrar yahoo messenger mp3 pipes screensaver download app software',
  },
  {
    title: 'Windows 95/98 SE & Dial-Up Modem Archive',
    url: 'http://www.yahoo.com',
    snippet: 'Classic Start menu, 56k V.90 modem poll, Y2K watch, and 14-category Yahoo! directory.',
    size: '28k',
    keywords: 'win95 win98 95 98se se start menu modem dialup 56k y2k bsod task manager flip 3d',
  },
  {
    title: 'The Book of Mozilla, 7:15 (Browser Easter Egg)',
    url: 'about:mozilla',
    snippet: 'And so at last the beast fell and the unbelievers rejoiced...',
    size: '4k',
    keywords: 'mozilla easter egg book netscape firefox crimson',
  },
];

export const Google2003Site: React.FC<ClassicSiteRenderProps> = ({
  url,
  query: propQuery,
  lang,
  navigate,
}) => {
  const isFa = lang === 'fa';
  const [input, setInput] = useState(propQuery ?? '');
  const [easterEgg, setEasterEgg] = useState<'none' | 'barrel' | 'askew' | 'gravity'>('none');
  const [calcAnswer, setCalcAnswer] = useState<string | null>(null);
  const [selectedThumb, setSelectedThumb] = useState<string | null>(null);

  const lower = url.toLowerCase();
  const isImages = lower.includes('/images');
  const isCached = lower.includes('/cached');
  const isSearch = !isImages && !isCached && (lower.includes('/search') || Boolean(propQuery));
  const cachedTarget = (() => {
    const m = /[?&]target=([^&]+)/i.exec(url);
    if (!m) return 'http://www.yahoo.com';
    try {
      return decodeURIComponent(m[1]);
    } catch {
      return m[1];
    }
  })();

  const activeQuery = (propQuery ?? input).trim();

  const checkEasterEgg = (q: string) => {
    const ql = q.trim().toLowerCase();
    setCalcAnswer(null);
    if (ql.includes('barrel roll')) {
      setEasterEgg('barrel');
      window.setTimeout(() => setEasterEgg('none'), 1100);
      return true;
    }
    if (ql === 'askew' || ql === 'tilt') {
      setEasterEgg('askew');
      return true;
    }
    if (ql.includes('gravity')) {
      setEasterEgg('gravity');
      return true;
    }
    if (ql.includes('answer to life') || ql === '42') {
      setCalcAnswer('the answer to life, the universe, and everything = 42');
      return false;
    }
    if (/^\d+\s*[+\-*\/]\s*\d+$/.test(ql)) {
      try {
        const m = /^(\d+)\s*([+\-*\/])\s*(\d+)$/.exec(ql);
        if (m) {
          const a = Number(m[1]);
          const b = Number(m[3]);
          const op = m[2];
          const res = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : b !== 0 ? a / b : '∞';
          setCalcAnswer(`${a} ${op} ${b} = ${res}`);
        }
      } catch {
        /* ignore */
      }
      return false;
    }
    return false;
  };

  const results = useMemo(() => {
    const q = activeQuery.toLowerCase();
    if (!q) return GOOGLE_INDEX.slice(0, 7);
    const hits = GOOGLE_INDEX.filter((item) => item.keywords.includes(q) || item.title.toLowerCase().includes(q));
    return hits.length > 0 ? hits : GOOGLE_INDEX.slice(0, 4);
  }, [activeQuery]);

  const handleSearch = (rawQuery?: string, lucky = false) => {
    const q = (rawQuery ?? input).trim();
    if (!q) return;
    setInput(q);
    if (checkEasterEgg(q)) return;
    if (lucky) {
      const first = GOOGLE_INDEX.find((i) => i.keywords.includes(q.toLowerCase())) ?? CLASSIC_SITES_CATALOG[0];
      navigate(first.url);
      return;
    }
    navigate(`http://www.google.com/search?q=${encodeURIComponent(q)}`, q);
  };

  const Wordmark: React.FC<{ small?: boolean }> = ({ small }) => (
    <span
      className={`font-bold select-none tracking-tight ${small ? 'text-2xl' : 'text-5xl sm:text-6xl'}`}
      style={{ fontFamily: '"Times New Roman", Georgia, serif', textShadow: '1px 2px 0 rgba(0,0,0,0.16)' }}
    >
      <span style={{ color: '#1849B5' }}>G</span>
      <span style={{ color: '#D62828' }}>o</span>
      <span style={{ color: '#EAB308' }}>o</span>
      <span style={{ color: '#1849B5' }}>g</span>
      <span style={{ color: '#15803D' }}>l</span>
      <span style={{ color: '#D62828' }}>e</span>
      <sup className="text-[10px] text-[#666] font-sans ml-0.5">™</sup>
    </span>
  );

  const thumbObj = GOOGLE_2003_THUMBS.find((t) => t.id === selectedThumb);
  const cachedMeta = getSiteMetaById(
    cachedTarget.includes('yahoo') ? 'yahoo98' : cachedTarget.includes('cern') ? 'cern93' : cachedTarget.includes('geo') ? 'geocities99' : 'google03',
  );

  return (
    <div
      className="relative min-h-full w-full bg-white text-black select-text overflow-x-hidden transition-transform duration-500"
      style={{
        fontFamily: 'Arial, sans-serif',
        transform:
          easterEgg === 'barrel'
            ? 'rotate(360deg)'
            : easterEgg === 'askew'
              ? 'rotate(2.5deg)'
              : 'none',
      }}
    >
      {/* Floating Reset Pills for Easter Eggs */}
      {easterEgg !== 'none' && (
        <div className="sticky top-2 z-50 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={() => setEasterEgg('none')}
            className="pointer-events-auto px-3 py-1 bg-[#3366CC] text-white text-[11px] font-bold border border-black shadow cursor-pointer"
          >
            {easterEgg === 'gravity' ? 'Restore Gravity' : 'Straighten Page'}
          </button>
        </div>
      )}

      {/* Cached View Banner */}
      {isCached && (
        <div className="p-3 space-y-3">
          <div className="p-3 bg-[#FFFBEB] border-2 border-[#D97706] text-[11.5px] space-y-1.5">
            <div>
              This is <strong>G o o g l e&apos;s</strong> cache of{' '}
              <span className="font-mono text-[#0000CC]">{cachedTarget}</span> as retrieved on{' '}
              <strong>14 Oct 2003 18:42:11 GMT</strong>.
            </div>
            <div className="flex gap-2 flex-wrap">
              <button type="button" onClick={() => navigate(cachedTarget)} className="px-2.5 py-0.5 bg-[#E5E5E5] border border-[#666] font-bold cursor-pointer">
                View Live Page
              </button>
              <button type="button" onClick={() => navigate('http://www.google.com')} className="px-2.5 py-0.5 bg-white border border-[#999] text-[#0000CC] underline cursor-pointer">
                Back to Google
              </button>
            </div>
          </div>
          <div className="p-4 border border-[#CCC] bg-[#FAFAFA] space-y-1">
            <div className="font-bold text-sm">{cachedMeta?.title ?? cachedTarget}</div>
            <p className="text-xs text-[#333]">{cachedMeta?.descriptionEn ?? 'Preserved Museum Snapshot.'}</p>
          </div>
        </div>
      )}

      {/* Images Tab */}
      {isImages && (
        <div className="p-3 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b-2 border-[#3366CC] pb-2">
            <button type="button" onClick={() => navigate('http://www.google.com')} className="bg-transparent border-0 cursor-pointer">
              <Wordmark small />
            </button>
            <div className="flex gap-1 text-[11px] font-bold">
              <button type="button" onClick={() => navigate('http://www.google.com')} className="px-2.5 py-1 bg-[#EFEFEF] border border-[#999] cursor-pointer">Web</button>
              <span className="px-2.5 py-1 bg-[#3366CC] text-white border border-[#3366CC]">Images</span>
              <button type="button" onClick={() => navigate('http://www.yahoo.com')} className="px-2.5 py-1 bg-[#EFEFEF] border border-[#999] cursor-pointer">Directory</button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {GOOGLE_2003_THUMBS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedThumb(t.id)}
                className="p-1.5 border border-[#CCC] hover:border-[#3366CC] bg-white text-left cursor-pointer space-y-1"
              >
                <div className="aspect-[120/76] border border-[#999] overflow-hidden">{t.renderSvg()}</div>
                <div className="text-[11px] text-[#0000CC] underline font-bold truncate">{t.title}</div>
                <div className="text-[9.5px] text-[#008000] font-mono">{t.dims} - {t.size} - {t.filename}</div>
              </button>
            ))}
          </div>
          {thumbObj && (
            <div className="fixed inset-0 z-[120] bg-black/75 flex items-center justify-center p-4" onClick={() => setSelectedThumb(null)}>
              <div className="bg-white border-2 border-[#3366CC] p-3 max-w-sm w-full space-y-2" onClick={(e) => e.stopPropagation()}>
                <div className="aspect-[120/76] border border-[#999]">{thumbObj.renderSvg()}</div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">{thumbObj.title}</span>
                  <button type="button" onClick={() => setSelectedThumb(null)} className="px-2 py-0.5 bg-[#E5E5E5] border border-[#666] cursor-pointer font-bold">Close</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search Results View */}
      {isSearch && (
        <div className="p-3 sm:p-4 space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <button type="button" onClick={() => navigate('http://www.google.com')} className="bg-transparent border-0 cursor-pointer"><Wordmark small /></button>
            <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} className="flex-1 min-w-0 px-2 py-1 border border-[#7F9DB9] text-[12px]" />
              <button type="submit" className="min-h-[32px] px-3 bg-[#E5E5E5] border-2 border-t-white border-l-white border-r-[#555] border-b-[#555] text-[11px] font-bold cursor-pointer">Google Search</button>
            </form>
          </div>

          <div className="px-2 py-1 bg-[#E5ECF9] border-t-2 border-[#3366CC] text-[11px] flex justify-between flex-wrap gap-1">
            <span><strong>Web</strong></span>
            <span>Results <strong>1 - {results.length}</strong> of about <strong>{results.length * 1420}</strong> for <strong>{activeQuery || 'museum'}</strong> (0.04 seconds)</span>
          </div>

          {calcAnswer && (
            <div className="p-2.5 border border-[#3366CC] bg-[#F5F9FF] text-[13px] font-bold flex items-center gap-2">
              <span className="px-1.5 py-0.5 bg-[#3366CC] text-white text-[10px] font-mono">CALC</span>
              <span>{calcAnswer}</span>
            </div>
          )}

          <div className="space-y-3.5 max-w-2xl">
            {results.map((r) => (
              <div key={r.url} className="space-y-0.5">
                <button type="button" onClick={() => navigate(r.url)} className="text-[14px] text-[#0000CC] underline cursor-pointer bg-transparent border-0 p-0 text-left font-medium">
                  {r.title}
                </button>
                <p className="text-[11.5px] text-[#222] leading-snug">{r.snippet}</p>
                <div className="text-[10.5px] text-[#008000] font-mono flex items-center gap-2 flex-wrap">
                  <span>{r.url.replace(/^https?:\/\//, '')} - {r.size}</span>
                  <button type="button" onClick={() => navigate(`http://www.google.com/cached?target=${encodeURIComponent(r.url)}`)} className="text-[#7777CC] underline cursor-pointer bg-transparent border-0 p-0 font-sans">
                    Cached
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Home View */}
      {!isImages && !isCached && !isSearch && (
        <div
          className="flex flex-col items-center justify-center min-h-[380px] p-4 space-y-4 transition-transform duration-700"
          style={{
            transform: easterEgg === 'gravity' ? 'translateY(140px) rotate(-4deg)' : 'none',
          }}
        >
          <Wordmark />

          <div className="flex items-center gap-0.5 text-[11.5px] border-b-2 border-[#3366CC]">
            <span className="px-3 py-1 bg-[#3366CC] text-white font-bold">Web</span>
            <button type="button" onClick={() => navigate('http://www.google.com/images')} className="px-3 py-1 bg-[#EFEFEF] hover:bg-[#E0E7FF] text-[#0000CC] underline cursor-pointer border-0">Images</button>
            <button type="button" onClick={() => navigate('bbs://compuserve.1985')} className="px-3 py-1 bg-[#EFEFEF] hover:bg-[#E0E7FF] text-[#0000CC] underline cursor-pointer border-0">Groups</button>
            <button type="button" onClick={() => navigate('http://www.yahoo.com')} className="px-3 py-1 bg-[#EFEFEF] hover:bg-[#E0E7FF] text-[#0000CC] underline cursor-pointer border-0">Directory</button>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="w-full max-w-md space-y-2.5 text-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isFa ? 'جستجو در کل موزه و ۷ سایت کلاسیک...' : 'Search all 7 classic sites & 9 Windows eras...'}
              className="w-full min-h-[36px] px-2.5 border border-[#7F9DB9] text-[13px] shadow-inner focus:outline-none"
            />
            <div className="flex justify-center gap-2 flex-wrap">
              <button type="submit" className="min-h-[34px] px-3.5 bg-[#E5E5E5] hover:bg-[#D5D5D5] border-2 border-t-white border-l-white border-r-[#555] border-b-[#555] text-[11.5px] font-semibold cursor-pointer">
                Google Search
              </button>
              <button type="button" onClick={() => handleSearch(input || 'winamp', true)} className="min-h-[34px] px-3.5 bg-[#E5E5E5] hover:bg-[#D5D5D5] border-2 border-t-white border-l-white border-r-[#555] border-b-[#555] text-[11.5px] font-semibold cursor-pointer">
                I&apos;m Feeling Lucky
              </button>
            </div>
          </form>

          {calcAnswer && (
            <div className="p-2 border border-[#3366CC] bg-[#F5F9FF] text-[12px] font-bold">
              {calcAnswer}
            </div>
          )}

          {/* Subtle Try-It Easter Egg Chips */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px]">
            <span className="text-[#555]">{isFa ? 'ایستر اگ‌ها:' : 'Try:'}</span>
            {['do a barrel roll', 'askew', 'google gravity', 'answer to life'].map((eg) => (
              <button
                key={eg}
                type="button"
                onClick={() => handleSearch(eg)}
                className="px-2 py-0.5 border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#E0E7FF] text-[#0000CC] underline cursor-pointer"
              >
                {eg}
              </button>
            ))}
          </div>

          <div className="text-[10.5px] text-[#555] pt-2 pb-12">
            ©2003 Google — Searching 3,083,324,652 web pages
          </div>
        </div>
      )}
    </div>
  );
};

/* ========================================================================= */
/* 2. MSN HOTMAIL (2002) — LIVE 2.00 MB STORAGE WARNING INBOX                */
/* ========================================================================= */

const HOTMAIL_KEY = 'win_sim_hotmail02_v1';

interface HotmailMsg {
  id: string;
  folder: 'inbox' | 'sent' | 'trash';
  from: string;
  subject: string;
  date: string;
  sizeKB: number;
  read: boolean;
  hasAttachment?: 'cat' | 'invoice' | 'winrar';
  body: string;
  linkUrl?: string;
}

const DEFAULT_HOTMAIL: HotmailMsg[] = [
  { id: 'hm-1', folder: 'inbox', from: 'Aunt Susan', subject: 'cute_cat_dancing.bmp (UNCOMPRESSED!)', date: 'Oct 14', sizeKB: 510, read: false, hasAttachment: 'cat', body: 'Look at this adorable dancing cat I scanned on my HP DeskJet! Sorry it is 510 KB — I saved it as a Bitmap!' },
  { id: 'hm-2', folder: 'inbox', from: 'Yahoo! Messenger', subject: 'You missed 17 BUZZ!!! alerts while offline', date: 'Oct 13', sizeKB: 420, read: false, body: 'Your buddy Ali_98 buzzed your screen 17 times between 2:10 AM and 2:14 AM. Upgrade to Broadband?' },
  { id: 'hm-3', folder: 'inbox', from: 'FWD: FWD: URGENT!', subject: 'Send to 10 friends in 5 mins or lose 56k!', date: 'Oct 12', sizeKB: 340, read: false, body: 'Bill Gates is testing Hotmail! Forward this chain mail to 10 friends immediately or your modem will drop to 14.4k forever!' },
  { id: 'hm-4', folder: 'inbox', from: 'ISP Billing Dept', subject: 'Dial-Up Phone Bill: 142 Hours Online!', date: 'Oct 10', sizeKB: 280, read: true, hasAttachment: 'invoice', body: 'Your household stayed connected to COM1 for 142 hours in October. Please remind family members not to pick up the kitchen phone.' },
  { id: 'hm-5', folder: 'inbox', from: 'WinRAR Licensing', subject: 'Your 40-Day Trial Has Expired (Day 9,125)', date: 'Oct 08', sizeKB: 210, read: true, body: 'Please note WinRAR is not free software. After a 40 day trial period you must either buy a license or remove it from your PC. (We know you will click Close anyway.)' },
  { id: 'hm-6', folder: 'inbox', from: 'WebMaster99', subject: 'Signed your GeoCities Guestbook!', date: 'Oct 05', sizeKB: 190, read: true, linkUrl: 'http://www.geocities.com/SiliconValley/98', body: 'Hey dude! Loved your 3-track MIDI Jukebox! Visit SiliconValley/98 anytime!' },
  { id: 'hm-7', folder: 'inbox', from: 'MSN Hotmail Staff', subject: 'Welcome to your FREE 2MB Account!', date: 'Oct 01', sizeKB: 180, read: true, body: 'Enjoy 2.00 MB of free web-based e-mail storage! Tip: Delete large BMP attachments and Empty Trash to free up space.' },
];

export const Hotmail2002Site: React.FC<ClassicSiteRenderProps> = ({
  lang,
  navigate,
  userProfile,
}) => {
  const isFa = lang === 'fa';
  const [messages, setMessages] = useState<HotmailMsg[]>(() => {
    try {
      const raw = localStorage.getItem(HOTMAIL_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (Array.isArray(p) && p.length > 0) return p;
      }
    } catch {
      /* ignore */
    }
    return DEFAULT_HOTMAIL;
  });
  const [folder, setFolder] = useState<'inbox' | 'sent' | 'trash' | 'compose'>('inbox');
  const [openMsgId, setOpenMsgId] = useState<string | null>(null);
  const [toField, setToField] = useState('friend98@hotmail.com');
  const [subjectField, setSubjectField] = useState('');
  const [bodyField, setBodyField] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const persist = (next: HotmailMsg[]) => {
    setMessages(next);
    try {
      localStorage.setItem(HOTMAIL_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  // Total KB across all non-empty folders (calibrated near 1.94 MB start)
  const totalKB = Math.min(2130, messages.reduce((acc, m) => acc + m.sizeKB, 0));
  const usedMB = (Math.min(2000, totalKB === 2130 ? 1940 : totalKB) / 1000).toFixed(2);
  const pct = Math.min(100, Math.round((Number(usedMB) / 2.0) * 100));
  const barColor = pct >= 85 ? '#DC2626' : pct >= 55 ? '#F59E0B' : '#16A34A';

  const visibleMsgs = messages.filter((m) => m.folder === folder);
  const activeMsg = messages.find((m) => m.id === openMsgId);
  const trashCount = messages.filter((m) => m.folder === 'trash').length;
  const unreadCount = messages.filter((m) => m.folder === 'inbox' && !m.read).length;

  const flashToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2000);
  };

  const deleteMsg = (id: string) => {
    persist(messages.map((m) => (m.id === id ? { ...m, folder: 'trash' } : m)));
    if (openMsgId === id) setOpenMsgId(null);
    flashToast(isFa ? 'به سطل زباله منتقل شد (Empty Trash بزنید!)' : 'Moved to Trash Can — Empty Trash to free space!');
  };

  const emptyTrash = () => {
    persist(messages.filter((m) => m.folder !== 'trash'));
    flashToast(isFa ? 'سطل زباله خالی شد! فضا آزاد شد.' : 'Trash emptied! Storage reclaimed.');
  };

  const sendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectField.trim()) return;
    const item: HotmailMsg = {
      id: `hm-s-${Date.now()}`,
      folder: 'sent',
      from: userProfile?.displayName || 'you@hotmail.com',
      subject: subjectField.trim(),
      date: 'Just now',
      sizeKB: 12,
      read: true,
      body: bodyField.trim() || '(Sent from Windows Museum Hotmail 2002)',
    };
    persist([item, ...messages]);
    setSubjectField('');
    setBodyField('');
    setFolder('sent');
    flashToast(isFa ? 'ایمیل ارسال شد!' : 'Message sent!');
  };

  return (
    <div className="min-h-full w-full bg-[#DCE6F2] text-black select-text overflow-x-hidden" style={{ fontFamily: 'Tahoma, Verdana, Arial, sans-serif' }}>
      {/* Steel-blue MSN Hotmail Header */}
      <div className="bg-[#336699] text-white px-3 py-2 flex items-center justify-between gap-2 flex-wrap border-b-2 border-[#FFCC00]">
        <div className="flex items-center gap-2">
          <PixelMsnButterflySvg size={24} />
          <span className="text-base font-bold tracking-tight">MSN Hotmail</span>
        </div>
        <div className="text-[10.5px] font-mono">
          {userProfile?.displayName || 'Guest'}@hotmail.com · 2002
        </div>
      </div>

      {/* Live 2MB Storage Warning Bar */}
      <div className={`px-3 py-1.5 border-b border-[#999] flex items-center justify-between gap-2 flex-wrap text-[11px] ${pct >= 85 ? 'bg-[#FFF3CD]' : 'bg-[#ECFDF5]'}`}>
        <div className="flex items-center gap-2">
          <span className="font-bold">
            {usedMB} MB / 2.00 MB ({pct}%)
          </span>
          <div className="w-28 h-3 bg-white border border-[#555] overflow-hidden">
            <div className="h-full transition-all duration-300" style={{ width: `${pct}%`, background: barColor }} />
          </div>
          {pct >= 85 && (
            <span className="text-[#990000] font-bold">
              {isFa ? 'هشدار: صندوق تقریباً پر است!' : 'WARNING: Almost Full!'}
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={emptyTrash} disabled={trashCount === 0} className="px-2 py-0.5 bg-white disabled:opacity-45 border border-[#666] text-[10.5px] font-bold cursor-pointer">
            Empty Trash ({trashCount})
          </button>
          <button type="button" onClick={() => { persist(DEFAULT_HOTMAIL); setOpenMsgId(null); }} className="px-2 py-0.5 bg-white border border-[#666] text-[10.5px] cursor-pointer">
            Reset
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-3 py-1 bg-[#1D4ED8] text-white text-[11px] font-bold">{toast}</div>
      )}

      {/* Main 2-Col Hotmail Layout */}
      <div className="grid grid-cols-1 min-[560px]:grid-cols-12 min-h-[300px]">
        <aside className="min-[560px]:col-span-3 bg-[#EBF1F8] border-b min-[560px]:border-b-0 min-[560px]:border-r border-[#8EAAC8] p-2 flex min-[560px]:flex-col gap-1 flex-wrap text-[11px]">
          {[
            { id: 'inbox' as const, label: `Inbox (${unreadCount})` },
            { id: 'sent' as const, label: 'Sent Messages' },
            { id: 'trash' as const, label: `Trash Can (${trashCount})` },
            { id: 'compose' as const, label: 'Compose' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => { setFolder(f.id); setOpenMsgId(null); }}
              className={`min-h-[34px] px-2.5 text-left border cursor-pointer font-semibold ${
                folder === f.id ? 'bg-[#336699] text-white border-[#1E3A5F]' : 'bg-white border-[#9BB3CC] text-[#003366] hover:bg-[#DCE6F2]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </aside>

        <main className="min-[560px]:col-span-9 bg-white p-2.5">
          {folder === 'compose' ? (
            <form onSubmit={sendEmail} className="space-y-2 text-[11.5px]">
              <div className="font-bold text-[#336699] border-b border-[#CCC] pb-1">Compose New Message</div>
              <input type="text" value={toField} onChange={(e) => setToField(e.target.value)} placeholder="To:" className="w-full px-2 py-1 border border-[#7F9DB9]" />
              <input type="text" value={subjectField} onChange={(e) => setSubjectField(e.target.value)} placeholder="Subject:" className="w-full px-2 py-1 border border-[#7F9DB9]" />
              <textarea rows={5} value={bodyField} onChange={(e) => setBodyField(e.target.value)} placeholder="Write your 2002 email..." className="w-full px-2 py-1 border border-[#7F9DB9]" />
              <button type="submit" className="min-h-[34px] px-4 bg-[#336699] text-white font-bold border border-[#1E3A5F] cursor-pointer">Send</button>
            </form>
          ) : activeMsg ? (
            <div className="space-y-2.5 text-[11.5px]">
              <div className="flex items-center justify-between gap-2 border-b border-[#CCC] pb-1.5 flex-wrap">
                <button type="button" onClick={() => setOpenMsgId(null)} className="px-2 py-0.5 bg-[#E5E5E5] border border-[#666] cursor-pointer font-bold">← Back</button>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSubjectField(`Re: ${activeMsg.subject}`);
                      setToField(activeMsg.from);
                      setFolder('compose');
                      setOpenMsgId(null);
                    }}
                    className="px-2 py-0.5 bg-[#DCE6F2] border border-[#7F9DB9] font-bold cursor-pointer"
                  >
                    Reply
                  </button>
                  <button type="button" onClick={() => deleteMsg(activeMsg.id)} className="px-2 py-0.5 bg-[#FEE2E2] border border-[#DC2626] text-[#991B1B] font-bold cursor-pointer">Delete</button>
                </div>
              </div>
              <div className="p-2 bg-[#F8FAFC] border border-[#CBD5E1] text-[11px]">
                <div><strong>From:</strong> {activeMsg.from}</div>
                <div><strong>Subject:</strong> {activeMsg.subject}</div>
                <div><strong>Size:</strong> {activeMsg.sizeKB} KB</div>
              </div>
              <p className="leading-relaxed whitespace-pre-line">{activeMsg.body}</p>
              {activeMsg.hasAttachment === 'cat' && (
                <div className="inline-block p-2 border border-[#999] bg-[#F1F5F9]">
                  <PixelCatSvg size={96} />
                  <div className="text-[10px] font-mono mt-1">cute_cat_dancing.bmp (510 KB)</div>
                </div>
              )}
              {activeMsg.hasAttachment === 'invoice' && (
                <div className="p-2.5 border border-[#666] bg-[#FFFFF5] font-mono text-[10.5px]">
                  OCT 2002 DIAL-UP SUMMARY — 142 HRS @ COM1 56K = $42.60
                </div>
              )}
              {activeMsg.linkUrl && (
                <button type="button" onClick={() => navigate(activeMsg.linkUrl!)} className="text-[#0000CC] underline font-bold cursor-pointer bg-transparent border-0 p-0">
                  Visit {activeMsg.linkUrl} →
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-[#DCE6F2] border-b border-[#8EAAC8]">
                    <th className="p-1.5 w-6"></th>
                    <th className="p-1.5">From</th>
                    <th className="p-1.5">Subject</th>
                    <th className="p-1.5 text-right">Size</th>
                    <th className="p-1.5 text-right">Del</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleMsgs.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-[#666]">Folder is empty!</td></tr>
                  ) : visibleMsgs.map((m, idx) => (
                    <tr
                      key={m.id}
                      className={`border-b border-[#E2E8F0] hover:bg-[#FEF9C3] ${idx % 2 === 1 ? 'bg-[#F8FAFC]' : 'bg-white'} ${!m.read ? 'font-bold' : ''}`}
                    >
                      <td className="p-1.5">
                        {m.read ? <PixelEnvelopeOpenSvg size={14} /> : <PixelEnvelopeClosedSvg size={14} />}
                      </td>
                      <td className="p-1.5 whitespace-nowrap">{m.from}</td>
                      <td className="p-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMsgId(m.id);
                            if (!m.read) persist(messages.map((x) => (x.id === m.id ? { ...x, read: true } : x)));
                          }}
                          className="text-left text-[#0000CC] hover:underline cursor-pointer bg-transparent border-0 p-0 inline-flex items-center gap-1"
                        >
                          {m.hasAttachment && <PixelPaperclipSvg size={12} />}
                          <span>{m.subject}</span>
                        </button>
                      </td>
                      <td className="p-1.5 text-right font-mono text-[10px] whitespace-nowrap">{m.sizeKB} KB</td>
                      <td className="p-1.5 text-right">
                        {folder !== 'trash' ? (
                          <button type="button" onClick={() => deleteMsg(m.id)} className="px-1.5 py-0.5 text-[10px] bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] cursor-pointer">×</button>
                        ) : (
                          <button type="button" onClick={() => persist(messages.map((x) => (x.id === m.id ? { ...x, folder: 'inbox' } : x)))} className="px-1.5 py-0.5 text-[9.5px] bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] cursor-pointer">Restore</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 3. CNET DOWNLOAD.COM (2004) + PIXEL-FAITHFUL IE6 FILE DOWNLOAD DIALOG     */
/* ========================================================================= */

interface DownloadItem {
  id: string;
  name: string;
  file: string;
  category: 'Audio' | 'Utilities' | 'Messaging' | 'Themes';
  size: string;
  license: string;
  downloads: string;
  rating: number;
  editorsPick?: boolean;
  review: string;
  launchApp?: AppId;
}

const DOWNLOAD_CATALOG: DownloadItem[] = [
  { id: 'winamp', name: 'Winamp 2.91 Classic', file: 'winamp291_full.exe', category: 'Audio', size: '2.41 MB', license: 'Free', downloads: '14,820,104', rating: 5, editorsPick: true, review: '"It really whips the llama’s... well, you know! Best MP3 player ever!"', launchApp: 'winamp' },
  { id: 'winrar', name: 'WinRAR 3.30', file: 'wrar330.exe', category: 'Utilities', size: '985 KB', license: '40-day trial', downloads: '9,412,550', rating: 5, editorsPick: true, review: '"Day 4,380 of my 40-day trial. Still works like a charm!"', launchApp: 'explorer' },
  { id: 'yahoo', name: 'Yahoo! Messenger 6.0', file: 'ymsgr6_setup.exe', category: 'Messaging', size: '4.12 MB', license: 'Free', downloads: '6,980,210', rating: 5, review: '"10/10 — sending BUZZ!!! to my friends at 2 AM is legendary."', launchApp: 'yahoo' },
  { id: 'defrag', name: 'Disk Defragmenter Pro', file: 'defrag_blocks.exe', category: 'Utilities', size: '412 KB', license: 'Free', downloads: '3,110,480', rating: 4, review: '"Watching those red and blue blocks align is pure therapy."', launchApp: 'defrag' },
  { id: 'cdburner', name: 'Retro CD Burner Suite', file: 'cdburn_2004.exe', category: 'Audio', size: '1.85 MB', license: 'Free', downloads: '2,740,099', rating: 4, review: '"Burned my favorite MP3 mixtape onto a 700MB CD-R!"', launchApp: 'cdburner' },
  { id: 'mines', name: 'Minesweeper Classic Pack', file: 'winmine_xp.exe', category: 'Themes', size: '320 KB', license: 'Free', downloads: '5,214,000', rating: 5, review: '"Essential productivity killer on office computers since 1990."', launchApp: 'minesweeper' },
  { id: 'notepad', name: 'Notepad++ Retro Edition', file: 'notepad_classic.exe', category: 'Utilities', size: '240 KB', license: 'Free', downloads: '1,980,312', rating: 4, review: '"Hand-coding GeoCities HTML pages at lightning speed!"', launchApp: 'notepad' },
];

export const Download2004Site: React.FC<ClassicSiteRenderProps> = ({
  lang,
  isMuted,
  onLaunchApp,
}) => {
  const isFa = lang === 'fa';
  const [cat, setCat] = useState<'All' | DownloadItem['category']>('All');
  const [dlModal, setDlModal] = useState<{ item: DownloadItem; pct: number; done: boolean } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const startDownload = (item: DownloadItem) => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    setDlModal({ item, pct: 6, done: false });
    let cur = 6;
    timerRef.current = window.setInterval(() => {
      cur = Math.min(100, cur + 12);
      if (cur >= 100) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setDlModal({ item, pct: 100, done: true });
        playDownloadCompleteChime(isMuted);
        saveFileToVfsDownloads(
          `${item.file}.txt`,
          `CNET Download.com 2004 Package Receipt\nProgram: ${item.name}\nFile: ${item.file}\nCategory: ${item.category}\nSize: ${item.size}\nLicense: ${item.license}\nDownloads: ${item.downloads}\nNote: Saved to C:\\Downloads in Windows Museum · Collector's Edition Shared VFS.`,
          'download.com',
        );
      } else {
        setDlModal({ item, pct: cur, done: false });
      }
    }, 220);
  };

  const filtered = cat === 'All' ? DOWNLOAD_CATALOG : DOWNLOAD_CATALOG.filter((d) => d.category === cat);

  return (
    <div className="relative min-h-full w-full bg-[#ECECEC] text-[#111] select-text overflow-x-hidden" style={{ fontFamily: 'Verdana, Tahoma, Arial, sans-serif' }}>
      {/* Forest-Green CNET Header */}
      <div className="bg-gradient-to-b from-[#3A8450] to-[#235733] text-white px-3 py-2.5 flex items-center justify-between gap-2 flex-wrap border-b-2 border-[#FFCC00]">
        <div className="flex items-center gap-2">
          <PixelDownloadArrowSvg size={22} />
          <div>
            <div className="text-base font-black tracking-tight leading-none">CNET Download.com</div>
            <div className="text-[9.5px] opacity-85">Verified 2004 Shareware &amp; Freeware Archive</div>
          </div>
        </div>
        <div className="flex gap-1 text-[10px] flex-wrap">
          {(['All', 'Audio', 'Utilities', 'Messaging', 'Themes'] as const).map((c) => (
            <button key={c} type="button" onClick={() => setCat(c)} className={`px-2 py-1 border cursor-pointer font-bold ${cat === c ? 'bg-[#FFCC00] text-black border-black' : 'bg-black/25 text-white border-white/40'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Software Rows */}
      <div className="max-w-3xl mx-auto p-2.5 sm:p-3 space-y-2">
        {filtered.map((item) => (
          <div key={item.id} className="bg-white border border-[#999] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[13px] font-bold text-[#003399]">{item.name}</span>
                {item.editorsPick && (
                  <span className="px-1.5 py-0.5 bg-[#FFEB3B] border border-[#C99A2E] text-[9px] font-black text-black">
                    EDITORS&apos; PICK
                  </span>
                )}
                <span className="inline-flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => <PixelStarSvg key={n} filled={n <= item.rating} size={11} />)}
                </span>
              </div>
              <div className="text-[10.5px] text-[#444]">
                <strong>{item.license}</strong> · {item.size} · {item.downloads} downloads
              </div>
              <div className="text-[10.5px] italic text-[#333]">{item.review}</div>
            </div>
            <button
              type="button"
              onClick={() => startDownload(item)}
              className="min-h-[38px] px-3 py-1.5 bg-gradient-to-b from-[#3EA654] to-[#216E32] hover:brightness-110 text-white font-bold text-[11px] border border-[#0F3F1B] cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5"
            >
              <PixelDownloadArrowSvg size={15} />
              <span>{isFa ? 'دانلود' : 'Download Now'}</span>
            </button>
          </div>
        ))}
      </div>

      {/* Pixel-Faithful IE6 File Download Dialog */}
      {dlModal && (
        <div className="fixed inset-0 z-[125] bg-black/50 flex items-center justify-center p-3">
          <div className="w-full max-w-[340px] bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl overflow-hidden" style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}>
            <div className="flex items-center justify-between px-2.5 py-1 bg-[#0054E3] text-white text-[11px] font-bold">
              <span>{dlModal.done ? 'Download complete' : `${dlModal.pct}% of ${dlModal.item.file}`}</span>
              <button type="button" onClick={() => setDlModal(null)} className="w-4 h-4 bg-[#E04343] text-white text-[10px] leading-none font-bold cursor-pointer">×</button>
            </div>
            <div className="p-3 space-y-2.5 text-[11px]">
              <Ie6FlyingPaperSvg active={!dlModal.done} />
              <div className="font-semibold">
                {dlModal.done ? 'Download Complete!' : `Saving: ${dlModal.item.file} from download.com`}
              </div>
              <div className="h-4 w-full bg-white border border-[#7F9DB9] overflow-hidden p-[1px]">
                <div className="h-full bg-[#22C55E] transition-all duration-150" style={{ width: `${dlModal.pct}%` }} />
              </div>
              <div className="text-[10px] text-[#333] space-y-0.5">
                <div>Estimated time left: {dlModal.done ? '0 sec' : `${Math.max(1, Math.round((100 - dlModal.pct) / 25))} sec`}</div>
                <div>Transfer rate: {dlModal.done ? 'Finished' : '56.4 KB/Sec'}</div>
                <div>Size: {dlModal.item.size}</div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={!dlModal.done}
                  onClick={() => {
                    const app = dlModal.item.launchApp;
                    setDlModal(null);
                    if (app && onLaunchApp) onLaunchApp(app);
                  }}
                  className="min-h-[30px] px-3 bg-white disabled:opacity-45 border border-[#003C74] font-bold cursor-pointer"
                >
                  Open / Run
                </button>
                <button type="button" onClick={() => setDlModal(null)} className="min-h-[30px] px-3 bg-[#ECE9D8] border border-[#7F9DB9] cursor-pointer">
                  {dlModal.done ? 'Close' : 'Cancel'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
