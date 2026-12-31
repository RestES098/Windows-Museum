import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { openNode } from '../kernel/commands';
import { VFS_IDS, useVFS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import type {
  BrowserBookmark,
  BrowserHistoryEntry,
  ConnectionSpeedMode,
  Ie6ToolbarFlags,
  RetroBrowserShellProps,
  XpLunaPalette,
} from './browserTypes';
import {
  filterAutocompleteSuggestions,
  generatePeriodHtmlSource,
  getDefaultBookmarks,
  getDefaultHomeUrl,
  getSiteMetaById,
  resolveClassicUrl,
} from './classicWebRegistry';
import {
  playDialUpBurst,
  playIeNavClick,
  playPopupBlockedSound,
} from './retroBrowserAudio';
import {
  AboutBlankPage,
  AboutMozillaPage,
  ClassicSitePreviewStub,
  Ie6DnsErrorPage,
} from './sites/ClassicBuiltInPages';
import {
  Bbs1985Site,
  Cern1993Site,
  GeoCities1999Site,
  Yahoo1998Site,
} from './sites/ClassicSitesEarly';
import {
  Download2004Site,
  Google2003Site,
  Hotmail2002Site,
} from './sites/ClassicSites2000s';

const BOOKMARKS_STORAGE_KEY = 'win_sim_bookmarks_v1';
export const BROWSER_DOWNLOAD_EVENT = 'wes:browser-download';

export interface BrowserDownloadEntry {
  id: string;
  fileName: string;
  nodeId: string;
  folderId: string;
  sizeLabel: string;
  source: string;
}

export function ensureDownloadsFolderId(): string {
  const vfs = useVFS.getState();
  const existing = Object.values(vfs.nodes).find(
    (n) => n.parentId === VFS_IDS.rootC && n.kind === 'folder' && n.name.toLowerCase() === 'downloads',
  );
  if (existing) return existing.id;
  const created = vfs.createFolder(VFS_IDS.rootC, 'Downloads');
  return created.id;
}

export function saveFileToVfsDownloads(fileName: string, content: string, source: string): BrowserDownloadEntry {
  const folderId = ensureDownloadsFolderId();
  const safeName = fileName.replace(/[\\/:*?"<>|]/g, '_').slice(0, 64) || 'saved-page.html';
  const node = useVFS.getState().createFile(folderId, safeName, content);
  const bytes = new TextEncoder().encode(content).length;
  const sizeLabel = bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`;
  const entry: BrowserDownloadEntry = {
    id: `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fileName: safeName,
    nodeId: node.id,
    folderId,
    sizeLabel,
    source,
  };
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<BrowserDownloadEntry>(BROWSER_DOWNLOAD_EVENT, { detail: entry }));
  }
  return entry;
}

const RETRO_BROWSER_CSS = `
@keyframes rb-spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
@keyframes rb-comet-a {
  0% { transform: translate(-8px, -8px); opacity: 0; }
  25% { opacity: 1; }
  100% { transform: translate(24px, 24px); opacity: 0; }
}
@keyframes rb-comet-b {
  0% { transform: translate(2px, -12px); opacity: 0; }
  35% { opacity: 1; }
  100% { transform: translate(28px, 16px); opacity: 0; }
}
@keyframes rb-popup-bounce {
  0% { transform: translate(-50%, -50%) scale(0.84); opacity: 0; }
  65% { transform: translate(-50%, -50%) scale(1.03); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
}
.rb-spin { animation: rb-spin 0.9s linear infinite; }
.rb-comet-1 { animation: rb-comet-a 0.72s linear infinite; }
.rb-comet-2 { animation: rb-comet-b 0.95s linear 0.28s infinite; }
.rb-popup-in { animation: rb-popup-bounce 260ms cubic-bezier(0.22, 1, 0.36, 1) both; }
`;

function normalizeXpTheme(raw?: string): XpLunaPalette {
  if (raw === 'Olive Green') return 'Olive Green';
  if (raw === 'Silver') return 'Silver';
  return 'Luna Blue';
}

function getXpChromePalette(theme: XpLunaPalette) {
  if (theme === 'Olive Green') {
    return {
      barBg: 'linear-gradient(180deg, #F3F5EA 0%, #E1E5CE 100%)',
      border: '#9BA676',
      accent: '#7D9249',
      backGrad: 'linear-gradient(180deg, #98CE60 0%, #5E9828 100%)',
      goGrad: 'linear-gradient(180deg, #88CC52 0%, #4C8C20 100%)',
      statusBg: '#E6E9D8',
      menuHover: '#93A070',
    };
  }
  if (theme === 'Silver') {
    return {
      barBg: 'linear-gradient(180deg, #F8F9FC 0%, #D9DDE8 100%)',
      border: '#9FA5B8',
      accent: '#7B8296',
      backGrad: 'linear-gradient(180deg, #74C45A 0%, #3E8E2A 100%)',
      goGrad: 'linear-gradient(180deg, #6EC155 0%, #3A8827 100%)',
      statusBg: '#E6E8F0',
      menuHover: '#B2B8C9',
    };
  }
  return {
    barBg: 'linear-gradient(180deg, #F6F5EE 0%, #ECE9D8 100%)',
    border: '#ACA899',
    accent: '#316AC5',
    backGrad: 'linear-gradient(180deg, #76C956 0%, #338922 100%)',
    goGrad: 'linear-gradient(180deg, #69BF4B 0%, #2D811C 100%)',
    statusBg: '#ECE9D8',
    menuHover: '#316AC5',
  };
}

function loadBookmarks(): BrowserBookmark[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return getDefaultBookmarks();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter(
        (b): b is BrowserBookmark =>
          b && typeof b.id === 'string' && typeof b.title === 'string' && typeof b.url === 'string',
      );
    }
  } catch {
    /* ignore */
  }
  return getDefaultBookmarks();
}

export const RetroBrowserShell: React.FC<RetroBrowserShellProps> = ({
  era,
  win9xEdition = '98',
  xpTheme: rawXpTheme,
  lang,
  isMuted,
  initialUrl,
  userProfile,
  onLaunchApp,
  onTitleChange,
  siteRenderers,
}) => {
  const isFa = lang === 'fa';
  const xpTheme = normalizeXpTheme(rawXpTheme);
  const xpPalette = getXpChromePalette(xpTheme);
  const isWin95Flat = era === '95' && win9xEdition === '95';
  const isWin98IE5 = era === '95' && win9xEdition !== '95';

  const makeEntry = (raw: string, explicitQuery?: string): BrowserHistoryEntry => {
    const r = resolveClassicUrl(raw);
    return { url: r.url, siteId: r.siteId, query: explicitQuery ?? r.query };
  };

  const [history, setHistory] = useState<BrowserHistoryEntry[]>(() => [
    makeEntry(initialUrl ?? getDefaultHomeUrl(era)),
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [addressText, setAddressText] = useState<string>(
    () => makeEntry(initialUrl ?? getDefaultHomeUrl(era)).url,
  );
  const [autocompleteOpen, setAutocompleteOpen] = useState(false);
  const [autocompleteIdx, setAutocompleteIdx] = useState(0);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [toolbarsMenuOpen, setToolbarsMenuOpen] = useState(false);
  const [bookmarks, setBookmarks] = useState<BrowserBookmark[]>(() => loadBookmarks());

  // 56k Dial-Up vs Broadband mode (56k ON by default on 3.1/95/98; Broadband on XP)
  const [speedMode, setSpeedMode] = useState<ConnectionSpeedMode>(() =>
    era === '3.1' || era === '95' ? '56k' : 'broadband',
  );
  const [loading, setLoading] = useState(false);
  const [revealPct, setRevealPct] = useState(100);
  const [statusPhase, setStatusPhase] = useState<string>('Done');

  // View Source Notepad modal
  const [sourceOpen, setSourceOpen] = useState(false);
  const [sourceCopied, setSourceCopied] = useState(false);

  // XP IE6 2004 Cluttered Toolbars (1 active by default!)
  const [ie6Toolbars, setIe6Toolbars] = useState<Ie6ToolbarFlags>({
    yahoo: false,
    google: true,
    smiley: false,
  });
  const [yahooBarQuery, setYahooBarQuery] = useState('');
  const [googleBarQuery, setGoogleBarQuery] = useState('');

  // XP Yellow Pop-Up Blocker bar & hilarious 1,000,000th Visitor pop-up
  const [popupBlockedCount, setPopupBlockedCount] = useState(0);
  const [popupBarVisible, setPopupBarVisible] = useState(false);
  const [popupBarSource, setPopupBarSource] = useState('');
  const [winnerPopupOpen, setWinnerPopupOpen] = useState(false);

  const loadTimerRef = useRef<number | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const prevEraRef = useRef(era);
  const activeEntry = history[historyIndex] ?? history[0];

  // Live Ctrl+F Find in Page & Real C:\Downloads Shelf
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findIdx, setFindIdx] = useState(0);
  const [downloads, setDownloads] = useState<BrowserDownloadEntry[]>([]);

  useEffect(() => {
    const meta = getSiteMetaById(activeEntry.siteId);
    const pageTitle = meta ? (isFa ? meta.titleFa : meta.title) : activeEntry.url;
    onTitleChange?.(pageTitle);
  }, [activeEntry.siteId, activeEntry.url, isFa, onTitleChange]);

  useEffect(() => {
    const onDl = (ev: Event) => {
      const entry = (ev as CustomEvent<BrowserDownloadEntry>).detail;
      if (entry?.fileName) {
        setDownloads((prev) => [entry, ...prev.slice(0, 3)]);
        soundEngine.playNotification(era);
      }
    };
    window.addEventListener(BROWSER_DOWNLOAD_EVENT, onDl);
    return () => window.removeEventListener(BROWSER_DOWNLOAD_EVENT, onDl);
  }, [era]);

  const findMatches = useMemo(() => {
    const q = findQuery.trim().toLowerCase();
    const root = viewportRef.current;
    if (!q || !root || !findOpen) return [] as HTMLElement[];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const hits: HTMLElement[] = [];
    const seen = new Set<HTMLElement>();
    let n = walker.nextNode();
    while (n) {
      if (n.nodeValue && n.nodeValue.toLowerCase().includes(q) && n.parentElement && !seen.has(n.parentElement)) {
        seen.add(n.parentElement);
        hits.push(n.parentElement);
        if (hits.length >= 60) break;
      }
      n = walker.nextNode();
    }
    return hits;
  }, [findQuery, findOpen, activeEntry.url]);

  useEffect(() => {
    if (findMatches.length === 0) return;
    const clamped = ((findIdx % findMatches.length) + findMatches.length) % findMatches.length;
    const el = findMatches[clamped];
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const prevOutline = el.style.outline;
    el.style.outline = '2px solid #F59E0B';
    const t = window.setTimeout(() => { el.style.outline = prevOutline; }, 900);
    return () => window.clearTimeout(t);
  }, [findIdx, findMatches]);

  const handleSavePage = () => {
    const slug = activeEntry.url.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '').slice(0, 28) || 'page';
    saveFileToVfsDownloads(`${slug}.html`, currentHtmlSource, activeEntry.url);
  };

  const stopLoading = useCallback(() => {
    if (loadTimerRef.current !== null) {
      window.clearInterval(loadTimerRef.current);
      loadTimerRef.current = null;
    }
    setLoading(false);
    setRevealPct(100);
    setStatusPhase('Stopped');
  }, []);

  const beginLoadAnimation = useCallback(
    (entry: BrowserHistoryEntry, mode: ConnectionSpeedMode) => {
      if (loadTimerRef.current !== null) {
        window.clearInterval(loadTimerRef.current);
        loadTimerRef.current = null;
      }

      if (entry.siteId === 'about_blank' || mode === 'broadband') {
        setLoading(false);
        setRevealPct(100);
        setStatusPhase('Done');
        return;
      }

      // Authentic 56k Dial-Up progressive horizontal scan-band reveal (~1.35s)
      const siteMeta = getSiteMetaById(entry.siteId);
      const totalKB = siteMeta?.approxBytesKB ?? 36.4;
      playDialUpBurst(isMuted);
      setLoading(true);
      setRevealPct(8);
      setStatusPhase('Connecting to host...');

      const start = performance.now();
      const durationMs = 1350;
      loadTimerRef.current = window.setInterval(() => {
        const elapsed = performance.now() - start;
        const rawPct = Math.min(1, elapsed / durationMs);
        // Quantize progress to feel like authentic 90s scan bands
        const steppedPct = Math.min(100, Math.max(8, Math.round((rawPct * 12) / 12 * 100)));
        const downloaded = (totalKB * rawPct).toFixed(1);
        const kbps = (3.9 + ((Math.floor(elapsed / 120) % 5) * 0.35)).toFixed(1);

        setRevealPct(steppedPct);
        if (rawPct < 0.2) {
          setStatusPhase(`Connecting to ${entry.url.replace(/^https?:\/\//, '').split('/')[0]}...`);
        } else if (rawPct < 1) {
          setStatusPhase(`Downloading ${downloaded} KB of ${totalKB.toFixed(1)} KB (${kbps} KB/sec)`);
        } else {
          if (loadTimerRef.current !== null) {
            window.clearInterval(loadTimerRef.current);
            loadTimerRef.current = null;
          }
          setLoading(false);
          setRevealPct(100);
          setStatusPhase('Done');
        }
      }, 95);
    },
    [isMuted],
  );

  useEffect(() => {
    return () => {
      if (loadTimerRef.current !== null) window.clearInterval(loadTimerRef.current);
    };
  }, []);

  // Reset homepage & sensible speed preset when switching between classic eras
  useEffect(() => {
    if (prevEraRef.current === era) return;
    prevEraRef.current = era;
    const home = makeEntry(getDefaultHomeUrl(era));
    setHistory([home]);
    setHistoryIndex(0);
    setAddressText(home.url);
    const nextSpeed: ConnectionSpeedMode = era === '3.1' || era === '95' ? '56k' : 'broadband';
    setSpeedMode(nextSpeed);
    setPopupBarVisible(false);
    setWinnerPopupOpen(false);
    setAutocompleteOpen(false);
    setFavoritesOpen(false);
    setToolbarsMenuOpen(false);
    beginLoadAnimation(home, nextSpeed);
  }, [era, beginLoadAnimation]);

  // Persist bookmarks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
    } catch {
      /* ignore */
    }
  }, [bookmarks]);

  const navigate = useCallback(
    (targetUrl: string, explicitQuery?: string) => {
      playIeNavClick(isMuted);
      const entry = makeEntry(targetUrl, explicitQuery);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        return [...sliced, entry];
      });
      setHistoryIndex((idx) => idx + 1);
      setAddressText(entry.url);
      setAutocompleteOpen(false);
      setFavoritesOpen(false);
      setToolbarsMenuOpen(false);
      setPopupBarVisible(false);
      beginLoadAnimation(entry, speedMode);
    },
    [beginLoadAnimation, historyIndex, isMuted, speedMode],
  );

  // Listen for live external navigation requests from WelcomeOverlay / ChronoDock / Mobile Companion
  useEffect(() => {
    const onExtNav = (e: Event) => {
      const detail = (e as CustomEvent<{ url?: string }>).detail;
      if (detail?.url) {
        navigate(detail.url);
      }
    };
    window.addEventListener('wes:browser-navigate', onExtNav);
    return () => window.removeEventListener('wes:browser-navigate', onExtNav);
  }, [navigate]);

  const goBack = () => {
    if (historyIndex <= 0) return;
    playIeNavClick(isMuted);
    const nextIdx = historyIndex - 1;
    const entry = history[nextIdx];
    setHistoryIndex(nextIdx);
    setAddressText(entry.url);
    beginLoadAnimation(entry, speedMode);
  };

  const goForward = () => {
    if (historyIndex >= history.length - 1) return;
    playIeNavClick(isMuted);
    const nextIdx = historyIndex + 1;
    const entry = history[nextIdx];
    setHistoryIndex(nextIdx);
    setAddressText(entry.url);
    beginLoadAnimation(entry, speedMode);
  };

  const reloadPage = () => {
    playIeNavClick(isMuted);
    beginLoadAnimation(activeEntry, speedMode);
  };

  const triggerPopupTest = useCallback(
    (sourceLabel?: string) => {
      if (era === 'xp') {
        playPopupBlockedSound(isMuted);
        setPopupBlockedCount((c) => c + 1);
        setPopupBarSource(sourceLabel ?? activeEntry.url);
        setPopupBarVisible(true);
      } else {
        setWinnerPopupOpen(true);
      }
    },
    [activeEntry.url, era, isMuted],
  );

  const addCurrentBookmark = () => {
    const exists = bookmarks.some((b) => b.url.toLowerCase() === activeEntry.url.toLowerCase());
    if (exists) return;
    const meta = getSiteMetaById(activeEntry.siteId);
    const newBm: BrowserBookmark = {
      id: `bm-${Date.now()}`,
      title: meta?.title ?? activeEntry.url.replace(/^https?:\/\//, ''),
      url: activeEntry.url,
      eraHint: era,
    };
    setBookmarks((prev) => [newBm, ...prev]);
  };

  const removeBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const suggestions = useMemo(() => filterAutocompleteSuggestions(addressText), [addressText]);
  const currentHtmlSource = useMemo(
    () => generatePeriodHtmlSource(activeEntry.siteId, activeEntry.url),
    [activeEntry.siteId, activeEntry.url],
  );

  const stackedToolbarCount =
    (ie6Toolbars.yahoo ? 1 : 0) + (ie6Toolbars.google ? 1 : 0) + (ie6Toolbars.smiley ? 1 : 0);
  const toolbarLossPct = stackedToolbarCount * 11 + 8;

  const handleAddressKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAutocompleteOpen(true);
      setAutocompleteIdx((i) => Math.min(Math.max(0, suggestions.length - 1), i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAutocompleteIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Escape') {
      setAutocompleteOpen(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (autocompleteOpen && suggestions[autocompleteIdx]) {
        navigate(suggestions[autocompleteIdx].url);
      } else {
        navigate(addressText);
      }
    }
  };

  const copySourceHtml = async () => {
    try {
      await navigator.clipboard.writeText(currentHtmlSource);
      setSourceCopied(true);
      window.setTimeout(() => setSourceCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const renderActivePage = () => {
    const commonProps = {
      url: activeEntry.url,
      siteId: activeEntry.siteId,
      query: activeEntry.query,
      era,
      win9xEdition,
      xpTheme,
      lang,
      isMuted,
      navigate,
      triggerPopupTest,
      onLaunchApp,
      userProfile,
    };

    // Plugin slot for Phase 4C-2 / 4C-3 full interactive sites
    const CustomSite = siteRenderers?.[activeEntry.siteId];
    if (CustomSite) return <CustomSite {...commonProps} />;

    switch (activeEntry.siteId) {
      case 'about_blank':
        return <AboutBlankPage {...commonProps} />;
      case 'about_mozilla':
        return <AboutMozillaPage {...commonProps} />;
      case 'dns_error':
        return <Ie6DnsErrorPage {...commonProps} />;
      case 'bbs85':
        return <Bbs1985Site {...commonProps} />;
      case 'cern93':
        return <Cern1993Site {...commonProps} />;
      case 'yahoo98':
        return <Yahoo1998Site {...commonProps} />;
      case 'geocities99':
        return <GeoCities1999Site {...commonProps} />;
      case 'google03':
        return <Google2003Site {...commonProps} />;
      case 'hotmail02':
        return <Hotmail2002Site {...commonProps} />;
      case 'download04':
        return <Download2004Site {...commonProps} />;
      default:
        return <ClassicSitePreviewStub {...commonProps} />;
    }
  };

  const isBbsSkin = era === '1.0';
  const isWin31Skin = era === '3.1';
  const isWin9xSkin = era === '95';
  const isXpSkin = era === 'xp';
  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;
  const isBookmarked = bookmarks.some(
    (b) => b.url.toLowerCase() === activeEntry.url.toLowerCase(),
  );

  // Reusable Speed Pill + View Source + Favorites strip
  const renderUtilityButtons = (dark = false) => (
    <div className="flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={() => setSpeedMode((m) => (m === '56k' ? 'broadband' : '56k'))}
        title={isBbsSkin ? 'Toggle 2400 BAUD vs Instant' : isFa ? 'تغییر سرعت اتصال بین ۵۶K و پرسرعت' : 'Toggle 56k Dial-Up vs Broadband loader'}
        className={`px-1.5 py-0.5 text-[10px] font-bold border cursor-pointer whitespace-nowrap ${
          dark
            ? speedMode === '56k'
              ? 'bg-[#39FF88]/20 border-[#39FF88]/60 text-[#39FF88]'
              : 'bg-[#00E5FF]/15 border-[#00E5FF]/50 text-[#00E5FF]'
            : speedMode === '56k'
              ? 'bg-[#FFF3CD] border-[#C99A2E] text-[#664D03]'
              : 'bg-[#E7F5FF] border-[#339AF0] text-[#0B5394]'
        }`}
      >
        {isBbsSkin
          ? (speedMode === '56k' ? '2400 BAUD' : 'Instant')
          : (speedMode === '56k' ? '56k' : 'DSL')}
      </button>

      <button
        type="button"
        onClick={() => setFindOpen((v) => !v)}
        title="Find in Page (Ctrl+F)"
        aria-label="Find in Page"
        className={`px-1.5 py-0.5 text-[10px] font-bold border cursor-pointer inline-flex items-center ${
          dark ? 'bg-black/40 border-[#00E5FF]/50 text-[#00E5FF]' : 'bg-white hover:bg-[#EEF2F7] border-[#7F9DB9] text-[#222]'
        }`}
      >
        <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" strokeLinecap="round" /></svg>
      </button>

      <button
        type="button"
        data-testid="retro-save-html-btn"
        onClick={handleSavePage}
        title={isFa ? 'ذخیره صفحه در C:\\Downloads' : 'Save Page (.html) to C:\\Downloads'}
        aria-label="Save Page"
        className={`px-1.5 py-0.5 text-[10px] font-bold border cursor-pointer inline-flex items-center gap-0.5 ${
          dark ? 'bg-black/40 border-[#39FF88]/50 text-[#39FF88]' : 'bg-white hover:bg-[#EEF2F7] border-[#7F9DB9] text-[#222]'
        }`}
      >
        <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8 2.5v7.5M5 7l3 3 3-3M2.5 12.5h11" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>

      <button
        type="button"
        onClick={() => setSourceOpen(true)}
        title={isFa ? 'مشاهده کد HTML دوره' : 'View period HTML source'}
        className={`px-1.5 py-0.5 text-[10px] font-mono font-bold border cursor-pointer whitespace-nowrap ${
          dark
            ? 'bg-black/40 border-[#00E5FF]/50 text-[#00E5FF] hover:bg-[#00E5FF]/20'
            : 'bg-white hover:bg-[#EEF2F7] border-[#7F9DB9] text-[#222]'
        }`}
      >
        &lt;HTML&gt;
      </button>
    </div>
  );

  return (
    <div
      className="relative flex flex-col w-full h-full overflow-hidden text-[11.5px]"
      style={{
        fontFamily: isBbsSkin
          ? '"Courier New", Consolas, monospace'
          : 'Tahoma, Verdana, Arial, sans-serif',
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
          e.preventDefault();
          e.stopPropagation();
          setFindOpen(true);
        } else if (e.key === 'Escape' && findOpen) {
          setFindOpen(false);
        }
      }}
      onClick={() => {
        if (favoritesOpen) setFavoritesOpen(false);
        if (toolbarsMenuOpen) setToolbarsMenuOpen(false);
      }}
    >
      <style>{RETRO_BROWSER_CSS}</style>

      {/* ============================================================ */}
      {/* SKIN 1: WINDOWS 1.0 (1985) — PHOSPHOR CRT BBS TERMINAL       */}
      {/* ============================================================ */}
      {isBbsSkin && (
        <div className="shrink-0 bg-[#041412] text-[#00E5FF] border-b border-[#00E5FF]/45 px-2.5 py-1.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10.5px] overflow-x-auto scrollbar-none whitespace-nowrap">
            <span className="font-bold tracking-wide text-[#39FF88]">
              COM1: 2400,N,8,1 · ATDT 555-0198 · CARRIER DETECTED
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {renderUtilityButtons(true)}
            </div>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <button
              type="button"
              disabled={!canGoBack}
              onClick={goBack}
              className="px-2 py-0.5 text-[10.5px] border border-[#00E5FF]/50 disabled:opacity-35 hover:bg-[#00E5FF]/20 cursor-pointer shrink-0"
            >
              [&lt; BACK]
            </button>
            <button
              type="button"
              onClick={() => navigate('bbs://compuserve.1985')}
              className="px-2 py-0.5 text-[10.5px] border border-[#39FF88]/60 text-[#39FF88] hover:bg-[#39FF88]/20 cursor-pointer shrink-0"
            >
              [BBS 1985]
            </button>
            <div className="relative flex-1 min-w-[140px]">
              <input
                type="text"
                value={addressText}
                onChange={(e) => {
                  setAddressText(e.target.value);
                  setAutocompleteOpen(true);
                  setAutocompleteIdx(0);
                }}
                onFocus={() => setAutocompleteOpen(true)}
                onBlur={() => window.setTimeout(() => setAutocompleteOpen(false), 160)}
                onKeyDown={handleAddressKeyDown}
                aria-label="BBS Address"
                className="w-full px-2 py-0.5 bg-black border border-[#00E5FF]/60 text-[#39FF88] font-mono text-[11px] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => navigate(addressText)}
              className="px-2 py-0.5 text-[10.5px] bg-[#00E5FF]/20 border border-[#00E5FF]/70 hover:bg-[#00E5FF]/35 cursor-pointer shrink-0"
            >
              [DIAL]
            </button>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SKIN 2: WINDOWS 3.1 (1992–94) — NETSCAPE NAVIGATOR 1.0       */}
      {/* ============================================================ */}
      {isWin31Skin && (
        <div className="shrink-0 bg-[#C0C0C0] text-black border-b-2 border-[#808080] select-none">
          <div className="flex items-center justify-between gap-2 px-2 py-0.5 border-b border-[#808080] text-[10.5px]">
            <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-none">
              <span>File</span>
              <span>Edit</span>
              <span>View</span>
              <span>Go</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFavoritesOpen((v) => !v);
                }}
                className="underline cursor-pointer bg-transparent border-0 p-0 text-[10.5px]"
              >
                Bookmarks
              </button>
              <span>Options</span>
            </div>
            <span className="text-[10px] font-bold text-[#000080] hidden sm:inline">
              Netscape Navigator 1.0
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 px-2 py-1 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-1 shrink-0">
              {[
                { label: 'Back', disabled: !canGoBack, onClick: goBack, icon: <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M12 8H4M7.5 4.5L4 8l3.5 3.5" /></svg> },
                { label: 'Forward', disabled: !canGoForward, onClick: goForward, icon: <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M4 8h8M8.5 4.5L12 8l-3.5 3.5" /></svg> },
                { label: 'Home', disabled: false, onClick: () => navigate(getDefaultHomeUrl(era)), icon: <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><path d="M2 7.5L8 2.5l6 5V13.5H10V9.5H6v4H2z" strokeLinejoin="round" /></svg> },
                { label: 'Reload', disabled: false, onClick: reloadPage, icon: <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.5L13 6M13 2.5V6H9.5" strokeLinecap="round" /></svg> },
                { label: 'Stop', disabled: !loading, onClick: stopLoading, icon: <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="#991B1B" strokeWidth="2.2" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg> },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={btn.disabled}
                  onClick={btn.onClick}
                  className="px-2 py-1 text-[10.5px] font-bold bg-[#C0C0C0] disabled:text-[#777] cursor-pointer active:translate-y-[1px] inline-flex items-center gap-1"
                  style={{
                    boxShadow:
                      'inset 1.5px 1.5px 0 #FFFFFF, inset -1.5px -1.5px 0 #404040, inset -2.5px -2.5px 0 #808080',
                  }}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              ))}
            </div>

            {/* Iconic Netscape shooting-comets N throbber */}
            <div
              title="Netscape Activity Indicator"
              className="relative w-8 h-8 shrink-0 overflow-hidden border-2 bg-[#041028] flex items-center justify-center"
              style={{
                borderTopColor: '#404040',
                borderLeftColor: '#404040',
                borderRightColor: '#FFFFFF',
                borderBottomColor: '#FFFFFF',
              }}
            >
              {loading && (
                <>
                  <span className="rb-comet-1 absolute w-3 h-[1.5px] bg-white rotate-45 rounded-full" />
                  <span className="rb-comet-2 absolute w-2.5 h-[1.5px] bg-[#7DD3FC] rotate-45 rounded-full" />
                </>
              )}
              <span
                className="relative z-10 font-serif font-black text-[18px] leading-none"
                style={{ color: loading ? '#7DD3FC' : '#E2E8F0' }}
              >
                N
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-2 pb-1.5">
            <span className="text-[10.5px] font-bold shrink-0">Location:</span>
            <input
              type="text"
              value={addressText}
              onChange={(e) => {
                setAddressText(e.target.value);
                setAutocompleteOpen(true);
                setAutocompleteIdx(0);
              }}
              onFocus={() => setAutocompleteOpen(true)}
              onBlur={() => window.setTimeout(() => setAutocompleteOpen(false), 160)}
              onKeyDown={handleAddressKeyDown}
              aria-label="Netscape Location"
              className="flex-1 min-w-[120px] px-1.5 py-0.5 bg-white text-black text-[11px] border-2"
              style={{
                borderTopColor: '#404040',
                borderLeftColor: '#404040',
                borderRightColor: '#FFFFFF',
                borderBottomColor: '#FFFFFF',
              }}
            />
            {renderUtilityButtons(false)}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SKIN 3: WINDOWS 95 (IE 4) vs WINDOWS 98 SE (IE 5)            */}
      {/* ============================================================ */}
      {isWin9xSkin && (
        <div className="shrink-0 bg-[#C0C0C0] text-black border-b border-[#808080] select-none">
          <div className="flex items-center justify-between gap-2 px-2 py-0.5 border-b border-[#808080] text-[10.5px]">
            <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-none">
              <span>File</span>
              <span>Edit</span>
              <span>View</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFavoritesOpen((v) => !v);
                }}
                className="cursor-pointer hover:bg-[#000080] hover:text-white px-1 bg-transparent border-0 text-[10.5px]"
              >
                Favorites
              </button>
              <span>Help</span>
            </div>
            <span className="text-[10px] font-bold text-[#000080] hidden sm:inline">
              {isWin95Flat ? 'Internet Explorer 4.0' : 'Internet Explorer 5.0'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-1.5 px-2 py-1 overflow-x-auto scrollbar-none border-b border-[#9C9C9C]">
            <div className="flex items-center gap-1 shrink-0">
              {[
                { label: 'Back', disabled: !canGoBack, onClick: goBack, icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#1E3A8A" strokeWidth="2.1" aria-hidden="true"><path d="M12.5 8H3.5M7.5 4L3.5 8l4 4" strokeLinecap="round" strokeLinejoin="round" /></svg> },
                { label: 'Forward', disabled: !canGoForward, onClick: goForward, icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#1E3A8A" strokeWidth="2.1" aria-hidden="true"><path d="M3.5 8h9M8.5 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg> },
                { label: 'Stop', disabled: !loading, onClick: stopLoading, icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#B91C1C" strokeWidth="2.2" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" /></svg> },
                { label: 'Refresh', disabled: false, onClick: reloadPage, icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#15803D" strokeWidth="2" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.5L13 6M13 2.5V6H9.5" strokeLinecap="round" /></svg> },
                { label: 'Home', disabled: false, onClick: () => navigate(getDefaultHomeUrl(era)), icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="#0EA5E9" stroke="#1E3A8A" strokeWidth="1.2" aria-hidden="true"><path d="M2 7.5L8 2.5l6 5V13.5H10V9.5H6v4H2z" strokeLinejoin="round" /></svg> },
                { label: 'Search', disabled: false, onClick: () => navigate('http://www.yahoo.com'), icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#334155" strokeWidth="1.8" aria-hidden="true"><circle cx="7" cy="7" r="4" /><path d="M10.2 10.2L13.5 13.5" strokeLinecap="round" /></svg> },
                { label: 'Favorites', disabled: false, onClick: () => setFavoritesOpen((v) => !v), icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" aria-hidden="true"><polygon points="8,1.5 10,5.8 14.5,6.3 11.2,9.5 12,14 8,11.8 4,14 4.8,9.5 1.5,6.3 6,5.8" /></svg> },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={btn.disabled}
                  onClick={(e) => { e.stopPropagation(); btn.onClick(); }}
                  className={`px-2 py-1 text-[9.5px] font-semibold bg-[#C0C0C0] disabled:opacity-45 cursor-pointer flex flex-col items-center gap-0.5 min-w-[44px] ${
                    isWin95Flat
                      ? 'border border-[#808080] hover:border-[#000]'
                      : 'border border-transparent hover:border-t-white hover:border-l-white hover:border-r-[#404040] hover:border-b-[#404040]'
                  }`}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              ))}
            </div>

            {/* Spinning orbital blue e throbber on Win 98 SE IE 5 */}
            <div
              className="w-7 h-7 shrink-0 flex items-center justify-center border bg-white"
              style={{
                borderTopColor: '#808080',
                borderLeftColor: '#808080',
                borderRightColor: '#FFFFFF',
                borderBottomColor: '#FFFFFF',
              }}
            >
              <div className={`relative w-5 h-5 flex items-center justify-center ${loading ? 'rb-spin' : ''}`}>
                <span className="font-black text-[15px] leading-none text-[#0058B0]">e</span>
                {isWin98IE5 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full border border-[#F5B400]/90 -rotate-45 scale-x-125 scale-y-50"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-2 py-1">
            <span className="text-[10.5px] shrink-0">Address</span>
            <input
              type="text"
              value={addressText}
              onChange={(e) => {
                setAddressText(e.target.value);
                setAutocompleteOpen(true);
                setAutocompleteIdx(0);
              }}
              onFocus={() => setAutocompleteOpen(true)}
              onBlur={() => window.setTimeout(() => setAutocompleteOpen(false), 160)}
              onKeyDown={handleAddressKeyDown}
              aria-label="IE Address"
              className="flex-1 min-w-[120px] px-1.5 py-0.5 bg-white text-black text-[11px] border"
              style={{
                borderTopColor: '#808080',
                borderLeftColor: '#808080',
                borderRightColor: '#FFFFFF',
                borderBottomColor: '#FFFFFF',
              }}
            />
            <button
              type="button"
              onClick={() => navigate(addressText)}
              className="px-2 py-0.5 text-[10.5px] font-bold bg-[#C0C0C0] border border-[#808080] hover:bg-[#D0D0D0] cursor-pointer shrink-0"
            >
              Go
            </button>
            {renderUtilityButtons(false)}
          </div>

          {/* Win 98 SE IE 5 Links Quick Strip */}
          {isWin98IE5 && (
            <div className="flex items-center gap-1.5 px-2 pb-1 text-[10px] border-t border-white/60 overflow-x-auto scrollbar-none">
              <span className="font-bold text-[#444] shrink-0">Links</span>
              {[
                { label: 'Yahoo!', url: 'http://www.yahoo.com' },
                { label: 'GeoCities', url: 'http://www.geocities.com/SiliconValley/98' },
                { label: 'CERN', url: 'http://info.cern.ch' },
                { label: 'Hotmail', url: 'http://www.hotmail.com' },
                { label: 'Google', url: 'http://www.google.com' },
              ].map((lnk) => (
                <button
                  key={lnk.url}
                  type="button"
                  onClick={() => navigate(lnk.url)}
                  className="px-1.5 py-0.2 hover:bg-[#000080] hover:text-white cursor-pointer shrink-0 bg-transparent border-0 text-[#111]"
                >
                  {lnk.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* SKIN 4: WINDOWS XP (2001–06) — INTERNET EXPLORER 6           */}
      {/* ============================================================ */}
      {isXpSkin && (
        <div
          className="shrink-0 text-black select-none border-b"
          style={{ background: xpPalette.barBg, borderColor: xpPalette.border }}
        >
          {/* Classic IE6 Menu Bar */}
          <div className="flex items-center justify-between gap-2 px-2 py-0.5 border-b border-black/15 text-[10.5px]">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
              <span>File</span>
              <span>Edit</span>
              <span>View</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFavoritesOpen((v) => !v);
                  setToolbarsMenuOpen(false);
                }}
                className="px-1 hover:text-white cursor-pointer bg-transparent border-0 text-[10.5px]"
                style={{ backgroundColor: favoritesOpen ? xpPalette.menuHover : 'transparent', color: favoritesOpen ? '#FFF' : undefined }}
              >
                Favorites ▾
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setToolbarsMenuOpen((v) => !v);
                  setFavoritesOpen(false);
                }}
                className="px-1 font-semibold cursor-pointer bg-transparent border-0 text-[10.5px]"
                style={{ backgroundColor: toolbarsMenuOpen ? xpPalette.menuHover : 'transparent', color: toolbarsMenuOpen ? '#FFF' : undefined }}
              >
                Toolbars ▾ ({stackedToolbarCount})
              </button>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {stackedToolbarCount >= 2 && (
                <span className="hidden sm:inline px-1.5 py-0.2 rounded bg-[#FFF3CD] border border-[#D4A017] text-[#664D03] text-[9.5px] font-bold">
                  {isFa
                    ? `${toolbarLossPct}٪ صفحه زیر تولبارها!`
                    : `Toolbars eating ${toolbarLossPct}% of screen!`}
                </span>
              )}
              <span className="text-[10px] font-bold opacity-75 hidden md:inline">
                IE 6 · {xpTheme}
              </span>
            </div>
          </div>

          {/* Standard XP Buttons + Glossy Green Round Back Button */}
          <div className="flex items-center justify-between gap-1.5 px-2 py-1 overflow-x-auto scrollbar-none border-b border-black/10">
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={!canGoBack}
                onClick={goBack}
                className="inline-flex items-center gap-1.5 pr-2 pl-0.5 py-0.5 rounded-full disabled:opacity-45 hover:bg-black/5 cursor-pointer"
                title={isFa ? 'بازگشت' : 'Back'}
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-white shadow-inner border border-[#245A1A]"
                  style={{ background: xpPalette.backGrad }}
                >
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12.5 8H3.5M7.5 4L3.5 8l4 4" /></svg>
                </span>
                <span className="text-[10.5px] font-semibold">Back</span>
              </button>
              <button
                type="button"
                disabled={!canGoForward}
                onClick={goForward}
                className="w-6 h-6 rounded-full flex items-center justify-center text-white disabled:opacity-40 border border-[#245A1A] cursor-pointer"
                style={{ background: xpPalette.backGrad }}
                title={isFa ? 'جلو' : 'Forward'}
              >
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8h9M8.5 4l4 4-4 4" /></svg>
              </button>
              <button
                type="button"
                disabled={!loading}
                onClick={stopLoading}
                className="px-2 py-0.5 rounded border border-transparent hover:border-[#ACA899] disabled:opacity-45 cursor-pointer text-[10.5px] inline-flex items-center gap-1"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" /><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" /></svg>
                <span>Stop</span>
              </button>
              <button
                type="button"
                onClick={reloadPage}
                className="px-2 py-0.5 rounded border border-transparent hover:border-[#ACA899] cursor-pointer text-[10.5px] inline-flex items-center gap-1"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#16A34A" strokeWidth="2" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.5L13 6M13 2.5V6H9.5" strokeLinecap="round" /></svg>
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(getDefaultHomeUrl(era))}
                className="px-2 py-0.5 rounded border border-transparent hover:border-[#ACA899] cursor-pointer text-[10.5px] inline-flex items-center gap-1"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 7.5L8 2.2l6 5.3V13.5H10V9.5H6v4H2z" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1" strokeLinejoin="round" /></svg>
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('http://www.google.com')}
                className="px-2 py-0.5 rounded border border-transparent hover:border-[#ACA899] cursor-pointer text-[10.5px] hidden sm:inline-flex items-center gap-1"
              >
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#2563EB" strokeWidth="1.9" aria-hidden="true"><circle cx="7" cy="7" r="4" /><path d="M10.2 10.2L13.5 13.5" strokeLinecap="round" /></svg>
                <span>Search</span>
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setFavoritesOpen((v) => !v); }}
                className="px-2 py-0.5 rounded border border-transparent hover:border-[#ACA899] cursor-pointer text-[10.5px] hidden sm:inline-flex items-center gap-1"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><polygon points="8,1.5 10,5.8 14.5,6.3 11.2,9.5 12,14 8,11.8 4,14 4.8,9.5 1.5,6.3 6,5.8" fill="#FACC15" stroke="#B45309" strokeWidth="1.1" /></svg>
                <span>Favorites</span>
              </button>
            </div>
            {renderUtilityButtons(false)}
          </div>

          {/* IE6 Address Bar + Glossy Green Go Button */}
          <div className="flex items-center gap-1.5 px-2 py-1 border-b border-black/15">
            <span className="text-[10.5px] text-[#444] shrink-0">Address</span>
            <input
              type="text"
              value={addressText}
              onChange={(e) => {
                setAddressText(e.target.value);
                setAutocompleteOpen(true);
                setAutocompleteIdx(0);
              }}
              onFocus={() => setAutocompleteOpen(true)}
              onBlur={() => window.setTimeout(() => setAutocompleteOpen(false), 160)}
              onKeyDown={handleAddressKeyDown}
              aria-label="IE6 Address"
              className="flex-1 min-w-[120px] px-2 py-0.5 bg-white text-black text-[11px] border border-[#7F9DB9] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => navigate(addressText)}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-white text-[10.5px] font-bold border border-[#245A1A] cursor-pointer shrink-0"
              style={{ background: xpPalette.goGrad }}
            >
              <span>Go</span>
            </button>
          </div>

          {/* Stackable 2004 Cluttered Toolbars */}
          {ie6Toolbars.yahoo && (
            <div className="flex items-center gap-1.5 px-2 py-1 bg-[#F2ECFA] border-b border-[#C4B5DC] overflow-x-auto scrollbar-none text-[10px]">
              <span className="font-black text-[#660099] shrink-0">YAHOO!</span>
              <input
                type="text"
                value={yahooBarQuery}
                onChange={(e) => setYahooBarQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate('http://www.yahoo.com', yahooBarQuery);
                }}
                placeholder="Search Yahoo!..."
                className="w-28 sm:w-40 px-1.5 py-0.5 bg-white border border-[#9E80C4] text-[10px]"
              />
              <button
                type="button"
                onClick={() => navigate('http://www.yahoo.com', yahooBarQuery)}
                className="px-1.5 py-0.5 bg-[#660099] text-white font-bold cursor-pointer shrink-0"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => navigate('http://www.hotmail.com')}
                className="px-1.5 py-0.5 bg-white border border-[#C4B5DC] cursor-pointer shrink-0"
              >
                Mail
              </button>
              <button
                type="button"
                onClick={() => navigate('http://www.download.com')}
                className="px-1.5 py-0.5 bg-white border border-[#C4B5DC] cursor-pointer shrink-0"
              >
                Downloads
              </button>
            </div>
          )}

          {ie6Toolbars.google && (
            <div className="flex items-center gap-1.5 px-2 py-1 bg-[#F3F4F6] border-b border-[#CBD5E1] overflow-x-auto scrollbar-none text-[10px]">
              <span className="font-bold shrink-0">
                <span className="text-[#1A56DB]">G</span>
                <span className="text-[#E02424]">o</span>
                <span className="text-[#E3A008]">o</span>
                <span className="text-[#1A56DB]">g</span>
                <span className="text-[#0E9F6E]">l</span>
                <span className="text-[#E02424]">e</span>
              </span>
              <input
                type="text"
                value={googleBarQuery}
                onChange={(e) => setGoogleBarQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate('http://www.google.com', googleBarQuery);
                }}
                placeholder="Search web..."
                className="w-28 sm:w-40 px-1.5 py-0.5 bg-white border border-[#94A3B8] text-[10px]"
              />
              <button
                type="button"
                onClick={() => navigate('http://www.google.com', googleBarQuery)}
                className="px-1.5 py-0.5 bg-white hover:bg-[#E2E8F0] border border-[#94A3B8] font-semibold cursor-pointer shrink-0"
              >
                Search
              </button>
              <div className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-[#CBD5E1] shrink-0">
                <span className="text-[9.5px] font-bold text-[#444]">PR 8/10</span>
                <span className="w-10 h-2 bg-[#E5E7EB] border border-[#9CA3AF] overflow-hidden inline-flex">
                  <span className="h-full w-4/5 bg-[#22C55E]" />
                </span>
              </div>
              <span className="px-1.5 py-0.5 bg-[#FEF3C7] border border-[#F59E0B]/60 text-[#92400E] font-bold shrink-0">
                Pop-ups blocked: {popupBlockedCount}
              </span>
            </div>
          )}

          {ie6Toolbars.smiley && (
            <div className="flex items-center gap-2 px-2 py-1 bg-gradient-to-r from-[#FFF7ED] via-[#FEF9C3] to-[#ECFDF5] border-b border-[#FDBA74] overflow-x-auto scrollbar-none text-[10px]">
              <span className="font-bold text-[#C2410C] shrink-0">FunBar 2004</span>
              <span className="shrink-0 inline-flex items-center gap-1">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" fill="#FDE047" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2 2M17.1 17.1l2 2M4.9 19.1l2-2M17.1 6.9l2-2" />
                </svg>
                <span>Tehran 24°C</span>
              </span>
              <button
                type="button"
                onClick={() => triggerPopupTest('Smiley FunBar 2004')}
                className="px-2 py-0.5 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold cursor-pointer shrink-0"
              >
                {isFa ? 'دریافت جایزه!' : 'Check Prize!'}
              </button>
              <button
                type="button"
                onClick={() => navigate('about:mozilla')}
                className="px-1.5 py-0.5 bg-white border border-[#FDBA74] cursor-pointer shrink-0"
              >
                Surprise!
              </button>
            </div>
          )}

          {/* Iconic Yellow XP Pop-Up Blocker Information Bar */}
          {popupBarVisible && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1 bg-[#FFFFE1] border-b border-[#ACA899] text-[10.5px] text-black">
              <div className="flex items-center gap-1.5 min-w-0">
                <svg width="14" height="14" viewBox="0 0 16 16" className="shrink-0" aria-hidden="true">
                  <path d="M8 1.5 13 3.5v4.2c0 3.3-2.2 5.9-5 6.8-2.8-.9-5-3.5-5-6.8V3.5L8 1.5Z" fill="#E6B800" stroke="#7A5E00" strokeWidth="1.2" />
                  <path d="M8 5v3.5M8 10.6v.4" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <span className="truncate">
                  {isFa
                    ? `پاپ‌آپ مسدود شد (${popupBarSource}). برای نمایش یک‌باره کلیک کنید.`
                    : `Pop-up blocked (${popupBarSource}). Click Allow Once to view...`}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setPopupBarVisible(false);
                    setWinnerPopupOpen(true);
                  }}
                  className="px-2 py-0.5 bg-white hover:bg-[#316AC5] hover:text-white border border-[#7F9DB9] font-semibold cursor-pointer"
                >
                  {isFa ? 'اجازه یک‌بار' : 'Allow Once'}
                </button>
                <button
                  type="button"
                  onClick={() => setPopupBarVisible(false)}
                  aria-label="Dismiss Pop-up Bar"
                  className="px-1.5 py-0.5 hover:bg-black/10 cursor-pointer font-bold"
                >
                  ×
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Shared Dropdown: Address Bar Autocomplete */}
      {autocompleteOpen && suggestions.length > 0 && (
        <div
          className="absolute left-2 right-2 top-[76px] z-[80] max-h-52 overflow-y-auto bg-white text-black border border-[#7F9DB9] shadow-xl text-[11px]"
          style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}
        >
          {suggestions.map((s, idx) => (
            <button
              key={s.url}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                navigate(s.url);
              }}
              className={`w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                idx === autocompleteIdx ? 'bg-[#316AC5] text-white' : 'hover:bg-[#E8F1FC]'
              }`}
            >
              <span className="truncate font-semibold">{s.url}</span>
              <span className={`text-[9.5px] shrink-0 ${idx === autocompleteIdx ? 'text-white/90' : 'text-[#555]'}`}>
                {s.badge}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Shared Dropdown: Favorites / Bookmarks */}
      {favoritesOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute left-2 top-8 z-[85] w-64 max-w-[90%] bg-[#ECE9D8] text-black border-2 border-[#7F9DB9] shadow-2xl p-2 space-y-1.5 text-[11px]"
          style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}
        >
          <div className="flex items-center justify-between border-b border-[#ACA899] pb-1 font-bold">
            <span>{isFa ? 'علاقه‌مندی‌ها (Favorites)' : 'Favorites'}</span>
            <button
              type="button"
              disabled={isBookmarked}
              onClick={addCurrentBookmark}
              className="px-1.5 py-0.5 text-[10px] bg-white hover:bg-[#316AC5] hover:text-white disabled:opacity-45 border border-[#7F9DB9] cursor-pointer"
            >
              {isBookmarked ? 'Saved' : '+ Add Current'}
            </button>
          </div>
          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="flex items-center justify-between gap-1 px-1.5 py-1 hover:bg-[#316AC5] hover:text-white group rounded-sm"
              >
                <button
                  type="button"
                  onClick={() => navigate(bm.url)}
                  className="flex-1 text-left truncate cursor-pointer bg-transparent border-0 p-0 text-[11px] group-hover:text-white inline-flex items-center gap-1"
                >
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="#FACC15" stroke="#B45309" strokeWidth="1" aria-hidden="true" className="shrink-0"><polygon points="8,1.5 10,5.8 14.5,6.3 11.2,9.5 12,14 8,11.8 4,14 4.8,9.5 1.5,6.3 6,5.8" /></svg>
                  <span className="truncate">{bm.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeBookmark(bm.id)}
                  aria-label="Remove bookmark"
                  className="px-1 text-[10px] opacity-60 hover:opacity-100 cursor-pointer bg-transparent border-0 group-hover:text-white"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* XP IE6 Toolbars Toggle Dropdown */}
      {isXpSkin && toolbarsMenuOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute left-28 top-6 z-[85] w-60 bg-[#ECE9D8] text-black border border-[#ACA899] shadow-2xl p-2 space-y-1 text-[11px]"
        >
          <div className="text-[10px] font-bold text-[#555] border-b border-[#ACA899] pb-1">
            {isFa ? 'تولبارهای نوستالژیک ۲۰۰۴:' : '2004 Cluttered Toolbars:'}
          </div>
          {(
            [
              { key: 'yahoo' as const, label: 'Yahoo! Companion Toolbar' },
              { key: 'google' as const, label: 'Google Toolbar v2 (PR 8/10)' },
              { key: 'smiley' as const, label: 'Smiley & Weather FunBar' },
            ] as const
          ).map((tb) => (
            <label
              key={tb.key}
              className="flex items-center gap-2 px-1.5 py-1 hover:bg-[#316AC5] hover:text-white cursor-pointer"
            >
              <input
                type="checkbox"
                checked={ie6Toolbars[tb.key]}
                onChange={(e) =>
                  setIe6Toolbars((prev) => ({ ...prev, [tb.key]: e.target.checked }))
                }
              />
              <span>{tb.label}</span>
            </label>
          ))}
        </div>
      )}

      {/* Live Ctrl+F Find in Page Bar */}
      {findOpen && (
        <div className="shrink-0 flex items-center gap-2 px-2.5 py-1 bg-[#FFFBEB] text-slate-900 border-b border-amber-400 text-[11px]">
          <span className="font-bold">Find:</span>
          <input
            autoFocus
            value={findQuery}
            onChange={(e) => { setFindQuery(e.target.value); setFindIdx(0); }}
            onKeyDown={(e) => { if (e.key === 'Enter') setFindIdx((i) => i + 1); }}
            placeholder="Find on page..."
            className="w-40 px-2 py-0.5 border border-slate-400 bg-white outline-none text-[11px]"
          />
          <span className="font-mono text-[10px] opacity-75">
            {findQuery.trim() ? `${findMatches.length > 0 ? ((findIdx % findMatches.length) + 1) : 0} / ${findMatches.length}` : '0 / 0'}
          </span>
          <button type="button" onClick={() => setFindIdx((i) => i - 1)} className="px-1.5 border border-slate-400 bg-white cursor-pointer">Prev</button>
          <button type="button" onClick={() => setFindIdx((i) => i + 1)} className="px-1.5 border border-slate-400 bg-white cursor-pointer">Next</button>
          <button type="button" onClick={() => setFindOpen(false)} className="ml-auto px-1.5 font-bold cursor-pointer">Close</button>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEWPORT + 56K PROGRESSIVE SCAN-BAND LOADER                  */}
      {/* ============================================================ */}
      <div ref={viewportRef} className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-white">
        <div
          className="min-h-full w-full transition-[clip-path] duration-75"
          style={
            loading && revealPct < 100
              ? { clipPath: `inset(0 0 ${Math.max(0, 100 - revealPct)}% 0)` }
              : undefined
          }
        >
          {renderActivePage()}
        </div>

        {loading && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed left-0 right-0 h-[2px]"
            style={{ display: 'none' }}
          />
        )}

        {/* Comedic Harmless "1,000,000th Visitor!" Pop-Up Dialog */}
        {winnerPopupOpen && (
          <div
            role="dialog"
            aria-label="1,000,000th Visitor Prize"
            className="rb-popup-in absolute left-1/2 top-1/2 z-[95] w-[300px] max-w-[90%] border-2 border-[#000080] bg-[#FFFFCC] text-black shadow-[8px_8px_0_rgba(0,0,0,0.45)]"
            style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}
          >
            <div className="flex items-center justify-between px-2 py-1 bg-gradient-to-r from-[#000080] to-[#FF0080] text-white text-[11px] font-bold">
              <span>CONGRATULATIONS!!!</span>
              <button
                type="button"
                onClick={() => setWinnerPopupOpen(false)}
                className="w-4 h-4 bg-[#C0C0C0] text-black text-[10px] leading-none font-black border border-black cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-3.5 text-center space-y-2.5">
              <div className="text-sm font-black text-[#CC0000]">
                YOU ARE THE 1,000,000th VISITOR!
              </div>
              <p className="text-[11px] text-[#222] leading-snug">
                {isFa
                  ? 'نگران نباشید، این فقط یک شوخی کلاسیک اینترنت سال ۲۰۰۴ است! هیچ خطری وجود ندارد.'
                  : 'Relax — this is a harmless 2004 museum recreation! Claim your imaginary Golden Floppy Disk.'}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setWinnerPopupOpen(false)}
                  className="px-3 py-1 bg-[#22C55E] border border-[#14532D] text-white text-[11px] font-bold cursor-pointer"
                >
                  {isFa ? 'بستن (شوخی بود!)' : 'Awesome, Close!'}
                </button>
                <button
                  type="button"
                  onClick={() => setWinnerPopupOpen(false)}
                  className="px-2.5 py-1 bg-[#E5E7EB] border border-[#6B7280] text-[11px] cursor-pointer"
                >
                  No Thanks
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Embedded Period HTML View Source Notepad Modal */}
        {sourceOpen && (
          <div
            role="dialog"
            aria-label="View Source"
            className="absolute inset-3 z-[98] flex flex-col bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-2.5 py-1 bg-[#0054E3] text-white text-[11px] font-bold">
              <span className="truncate">
                View Source — {activeEntry.url} (Notepad)
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void copySourceHtml()}
                  className="px-2 py-0.5 bg-white/20 hover:bg-white/30 text-white text-[10px] border border-white/40 cursor-pointer"
                >
                  {sourceCopied ? 'Copied' : 'Copy HTML'}
                </button>
                <button
                  type="button"
                  onClick={() => setSourceOpen(false)}
                  className="w-5 h-5 bg-[#E04343] hover:bg-[#C93030] text-white text-xs font-bold leading-none cursor-pointer"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-white p-2 font-mono text-[11px] leading-relaxed select-text">
              {currentHtmlSource.split('\n').map((line, idx) => (
                <div key={idx} className="flex gap-3 hover:bg-[#F1F5F9]">
                  <span className="w-6 text-right text-[#94A3B8] select-none shrink-0">
                    {idx + 1}
                  </span>
                  <span className="whitespace-pre-wrap break-all text-[#0F172A]">{line}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Real VFS C:\Downloads Shelf */}
      {downloads.length > 0 && (
        <div data-testid="retro-downloads-shelf" className="shrink-0 flex items-center gap-2 px-2 py-1 bg-[#E2E8F0] text-slate-900 border-t border-slate-400 text-[10.5px] overflow-x-auto">
          <span className="font-bold shrink-0">Downloads (C:\Downloads):</span>
          {downloads.map((d) => (
            <div key={d.id} className="flex items-center gap-1.5 px-2 py-0.5 bg-white border border-slate-400 shrink-0">
              <span className="font-semibold">{d.fileName}</span>
              <span className="text-[9.5px] opacity-65">({d.sizeLabel})</span>
              <button type="button" onClick={() => { const n = useVFS.getState().nodes[d.nodeId]; if (n) openNode(n); }} className="text-[#0054E3] underline cursor-pointer">Open</button>
              <button type="button" onClick={() => useWindowManager.getState().open('explorer', { folderId: d.folderId })} className="text-[#0054E3] underline cursor-pointer">Folder</button>
            </div>
          ))}
          <button type="button" onClick={() => setDownloads([])} className="ml-auto px-1.5 font-bold cursor-pointer">Clear</button>
        </div>
      )}

      {/* ============================================================ */}
      {/* ERA-AUTHENTIC STATUS BAR                                     */}
      {/* ============================================================ */}
      <div
        className={`shrink-0 flex items-center justify-between gap-2 px-2 py-0.5 text-[10.5px] border-t overflow-x-auto scrollbar-none whitespace-nowrap ${
          isBbsSkin
            ? 'bg-[#041412] text-[#39FF88] border-[#00E5FF]/40'
            : 'text-[#222] border-[#999]'
        }`}
        style={
          isBbsSkin
            ? undefined
            : { background: isXpSkin ? xpPalette.statusBg : '#C0C0C0' }
        }
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate font-medium">{statusPhase}</span>
          {loading && (
            <div className="w-24 h-2.5 bg-white border border-[#7F9DB9] overflow-hidden shrink-0">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${revealPct}%`,
                  background: isXpSkin ? '#22C55E' : '#000080',
                }}
              />
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 text-[10px]">
          <span>
            {isBbsSkin
              ? (speedMode === '56k' ? '2400 bps · COM1' : 'COM1 · Direct')
              : (speedMode === '56k' ? '56.0 Kbps' : 'Broadband')}
          </span>
          {!isBbsSkin && (
            <span className="border-l border-black/20 pl-2 inline-flex items-center gap-1">
              {isXpSkin && (
                <>
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="#B45309" strokeWidth="1.6" aria-hidden="true">
                    <rect x="3" y="7" width="10" height="7" rx="1.2" fill="#FDE68A" />
                    <path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" />
                  </svg>
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="#0284C7" strokeWidth="1.4" aria-hidden="true">
                    <circle cx="8" cy="8" r="6" fill="#BAE6FD" fillOpacity="0.55" />
                    <ellipse cx="8" cy="8" rx="3" ry="6" />
                    <path d="M2 8h12" />
                  </svg>
                </>
              )}
              <span>Internet</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
