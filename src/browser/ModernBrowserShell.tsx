import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { openNode } from '../kernel/commands';
import { useVFS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import {
  BROWSER_DOWNLOAD_EVENT,
  type BrowserDownloadEntry,
  saveFileToVfsDownloads,
} from './RetroBrowserShell';
import type { ClassicSiteRenderProps } from './browserTypes';
import { CLASSIC_SITES_CATALOG } from './classicWebRegistry';
import type {
  ModernBrowserExtensions,
  ModernBrowserShellProps,
  ModernBrowserTab,
  NetworkProfile,
} from './modernBrowserTypes';
import {
  getDefaultModernBookmarks,
  getDefaultModernHomeUrl,
  getEraCuratorSummary,
  getModernSiteMeta,
  getSslInfoForUrl,
  MODERN_SITES_CATALOG,
  resolveModernUrl,
  TAB_GROUP_PALETTE,
} from './modernWebRegistry';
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
import {
  DinoRunnerGame,
  ModernSitePreviewStub,
  NewTabSpeedDialPage,
} from './sites/ModernBuiltInPages';
import {
  Facebook2009Site,
  Twitter2011Site,
  Wikipedia2010Site,
  YouTube2009Site,
} from './sites/ModernSitesWeb2';
import {
  AiStudio2026Site,
  GitHubSite,
  InstagramSite,
} from './sites/ModernSites2020s';
import { SYSTEM_SETTINGS_CHANGE_EVENT, getSystemSettings } from '../system/systemSettingsStore';

const MODERN_BM_KEY = 'win_sim_modern_bookmarks_v1';

interface ModernBookmark {
  id: string;
  title: string;
  url: string;
}

interface ConsoleEntry {
  kind: 'info' | 'cmd' | 'out' | 'matrix';
  text: string;
}

function makeTab(url: string, idx = 1, groupColor?: string): ModernBrowserTab {
  const res = resolveModernUrl(url);
  return {
    id: `mtab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${idx}`,
    title: res.title,
    url: res.url,
    siteId: res.siteId,
    classicSiteId: res.classicSiteId,
    query: res.query,
    history: [res.url],
    historyIndex: 0,
    groupColor,
    faviconKind: res.faviconKind,
  };
}

function loadModernBookmarks(): ModernBookmark[] {
  try {
    const raw = localStorage.getItem(MODERN_BM_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p) && p.length > 0) return p;
    }
  } catch {
    /* ignore */
  }
  return getDefaultModernBookmarks();
}

export const ModernBrowserShell: React.FC<ModernBrowserShellProps> = ({
  era,
  win8Edition = '8.1',
  darkMode = false,
  lang,
  isMuted,
  initialUrl,
  navNonce,
  compactMobile = false,
  userProfile,
  onLaunchApp,
  onTitleChange,
  siteRenderers,
}) => {
  const isFa = lang === 'fa';
  const isVista = era === 'vista';
  const isWin7 = era === '7';
  const isWin8 = era === '8';
  const isWin10 = era === '10';
  const isWin11 = era === '11';

  const [tabs, setTabs] = useState<ModernBrowserTab[]>(() => [
    makeTab(initialUrl ?? getDefaultModernHomeUrl(era), 1, era === '7' ? TAB_GROUP_PALETTE[0] : undefined),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0]?.id ?? '');
  const [addressText, setAddressText] = useState<string>(initialUrl ?? getDefaultModernHomeUrl(era));
  const [searchBoxText, setSearchBoxText] = useState('');
  const [bookmarks, setBookmarks] = useState<ModernBookmark[]>(() => loadModernBookmarks());

  const [network, setNetwork] = useState<NetworkProfile>(() => {
    const s = getSystemSettings();
    return s.airplaneMode || !s.wifiEnabled ? 'offline' : 'fiber';
  });

  useEffect(() => {
    const syncNet = () => {
      const s = getSystemSettings();
      const offline = s.airplaneMode || !s.wifiEnabled;
      setNetwork((cur) => {
        if (offline && cur !== 'offline') return 'offline';
        if (!offline && cur === 'offline') return 'fiber';
        return cur;
      });
    };
    window.addEventListener(SYSTEM_SETTINGS_CHANGE_EVENT, syncNet);
    return () => window.removeEventListener(SYSTEM_SETTINGS_CHANGE_EVENT, syncNet);
  }, []);
  const [loadingPct, setLoadingPct] = useState(0);
  const [loading, setLoading] = useState(false);

  const [extensions, setExtensions] = useState<ModernBrowserExtensions>({
    adBlock: true,
    blockedCount: 3,
    darkReader: false,
  });
  const [incognito, setIncognito] = useState(false);
  const [zoom, setZoom] = useState<75 | 100 | 125>(100);
  const [readingView, setReadingView] = useState(false);
  const [verticalTabs, setVerticalTabs] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sslOpen, setSslOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sessionHistory, setSessionHistory] = useState<Array<{ title: string; url: string; time: string }>>([]);
  const [devToolsOpen, setDevToolsOpen] = useState(false);
  const [devToolsTab, setDevToolsTab] = useState<'elements' | 'console'>('console');
  const [consoleInput, setConsoleInput] = useState('');
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([
    { kind: 'info', text: `[Windows Museum · Collector's Edition] Modern Browser Engine ready (${era})` },
    { kind: 'info', text: 'Type "help" for Console commands (era, version, whoami, dino, dark, offline, matrix, clear).' },
  ]);

  const loadTimerRef = useRef<number | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const prevEraRef = useRef(era);
  const lastNonceRef = useRef(navNonce);

  // Live Ctrl+F Find in Page & Real C:\Downloads Shelf
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findIdx, setFindIdx] = useState(0);
  const [downloads, setDownloads] = useState<BrowserDownloadEntry[]>([]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId],
  );

  // Sync active tab URL into Omnibox & Window Titlebar
  useEffect(() => {
    if (activeTab) {
      setAddressText(activeTab.url);
      onTitleChange?.(activeTab.title);
    }
  }, [activeTab?.id, activeTab?.url, activeTab?.title, onTitleChange]);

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
  }, [findQuery, findOpen, activeTab?.url]);

  useEffect(() => {
    if (findMatches.length === 0) return;
    const clamped = ((findIdx % findMatches.length) + findMatches.length) % findMatches.length;
    const el = findMatches[clamped];
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const prevOutline = el.style.outline;
    el.style.outline = '2px solid #0EA5E9';
    const t = window.setTimeout(() => { el.style.outline = prevOutline; }, 900);
    return () => window.clearTimeout(t);
  }, [findIdx, findMatches]);

  const handleSaveCurrentPage = () => {
    if (!activeTab) return;
    const slug = activeTab.title.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '').slice(0, 28) || 'page';
    const html = `<!DOCTYPE html>\n<html><head><meta charset="utf-8"><title>${activeTab.title}</title></head>\n<body><h1>${activeTab.title}</h1><p>Saved from ${activeTab.url} in Windows Museum · Collector's Edition (${era}).</p></body></html>`;
    saveFileToVfsDownloads(`${slug}.html`, html, activeTab.url);
  };

  // Persist bookmarks
  useEffect(() => {
    try {
      localStorage.setItem(MODERN_BM_KEY, JSON.stringify(bookmarks));
    } catch {
      /* ignore */
    }
  }, [bookmarks]);

  const triggerLoadBar = useCallback((net: NetworkProfile) => {
    if (loadTimerRef.current !== null) {
      window.clearTimeout(loadTimerRef.current);
      loadTimerRef.current = null;
    }
    if (net === 'fiber' || net === 'offline') {
      setLoading(false);
      setLoadingPct(0);
      return;
    }
    const dur = net === '4g' ? 220 : 850;
    setLoading(true);
    setLoadingPct(35);
    loadTimerRef.current = window.setTimeout(() => {
      setLoadingPct(85);
      loadTimerRef.current = window.setTimeout(() => {
        setLoading(false);
        setLoadingPct(0);
      }, dur * 0.45);
    }, dur * 0.55);
  }, []);

  useEffect(() => {
    return () => {
      if (loadTimerRef.current !== null) window.clearTimeout(loadTimerRef.current);
    };
  }, []);

  const openNewTab = useCallback(
    (targetUrl = 'about:newtab', groupColor?: string) => {
      if (tabs.length >= 6) return;
      const t = makeTab(
        targetUrl,
        tabs.length + 1,
        groupColor ?? (isWin7 ? TAB_GROUP_PALETTE[tabs.length % TAB_GROUP_PALETTE.length] : undefined),
      );
      setTabs((prev) => [...prev, t]);
      setActiveTabId(t.id);
      setAddressText(t.url);
      triggerLoadBar(network);
    },
    [isWin7, network, tabs.length, triggerLoadBar],
  );

  const navigate = useCallback(
    (rawUrl: string, inNewTab = false) => {
      if (inNewTab) {
        openNewTab(rawUrl, activeTab?.groupColor);
        return;
      }
      const res = resolveModernUrl(rawUrl);
      setSslOpen(false);
      setHistoryOpen(false);
      setSessionHistory((prev) => [
        { title: res.title, url: res.url, time: new Date().toLocaleTimeString() },
        ...prev.slice(0, 24),
      ]);
      if (extensions.adBlock && res.siteId !== 'newtab' && res.siteId !== 'dino') {
        setExtensions((prev) => ({
          ...prev,
          blockedCount: prev.blockedCount + (res.siteId === 'classic_bridge' ? 2 : 1),
        }));
      }
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== activeTab.id) return t;
          const nextHist = [...t.history.slice(0, t.historyIndex + 1), res.url];
          return {
            ...t,
            title: res.title,
            url: res.url,
            siteId: res.siteId,
            classicSiteId: res.classicSiteId,
            query: res.query,
            history: nextHist,
            historyIndex: nextHist.length - 1,
            faviconKind: res.faviconKind,
          };
        }),
      );
      setAddressText(res.url);
      triggerLoadBar(network);
    },
    [activeTab?.groupColor, activeTab?.id, extensions.adBlock, network, openNewTab, triggerLoadBar],
  );

  // Switch default tab when era changes
  useEffect(() => {
    if (prevEraRef.current === era) return;
    prevEraRef.current = era;
    const t = makeTab(getDefaultModernHomeUrl(era), 1, era === '7' ? TAB_GROUP_PALETTE[0] : undefined);
    setTabs([t]);
    setActiveTabId(t.id);
    setAddressText(t.url);
    setReadingView(false);
    setVerticalTabs(false);
    setSidebarOpen(false);
    setSslOpen(false);
  }, [era]);

  // Honor external navigation nonce or wes:browser-navigate event
  useEffect(() => {
    if (navNonce !== undefined && navNonce !== lastNonceRef.current && initialUrl) {
      lastNonceRef.current = navNonce;
      navigate(initialUrl);
    }
  }, [navNonce, initialUrl, navigate]);

  useEffect(() => {
    const onExtNav = (e: Event) => {
      const detail = (e as CustomEvent<{ url?: string }>).detail;
      if (detail?.url) navigate(detail.url);
    };
    window.addEventListener('wes:browser-navigate', onExtNav);
    return () => window.removeEventListener('wes:browser-navigate', onExtNav);
  }, [navigate]);

  const closeTab = (id: string) => {
    setTabs((prev) => {
      if (prev.length === 1) {
        const replacement = makeTab('about:newtab', 1, isWin7 ? TAB_GROUP_PALETTE[0] : undefined);
        setActiveTabId(replacement.id);
        return [replacement];
      }
      const next = prev.filter((t) => t.id !== id);
      if (activeTabId === id) {
        setActiveTabId(next[next.length - 1].id);
      }
      return next;
    });
  };

  const goBack = () => {
    if (!activeTab || activeTab.historyIndex <= 0) return;
    const nextIdx = activeTab.historyIndex - 1;
    const nextUrl = activeTab.history[nextIdx];
    const res = resolveModernUrl(nextUrl);
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: res.url, title: res.title, siteId: res.siteId, classicSiteId: res.classicSiteId, query: res.query, historyIndex: nextIdx }
          : t,
      ),
    );
    triggerLoadBar(network);
  };

  const goForward = () => {
    if (!activeTab || activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const nextUrl = activeTab.history[nextIdx];
    const res = resolveModernUrl(nextUrl);
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: res.url, title: res.title, siteId: res.siteId, classicSiteId: res.classicSiteId, query: res.query, historyIndex: nextIdx }
          : t,
      ),
    );
    triggerLoadBar(network);
  };

  const toggleBookmark = () => {
    if (!activeTab) return;
    const exists = bookmarks.some((b) => b.url === activeTab.url);
    if (exists) {
      setBookmarks((prev) => prev.filter((b) => b.url !== activeTab.url));
    } else {
      setBookmarks((prev) => [{ id: `mb-${Date.now()}`, title: activeTab.title, url: activeTab.url }, ...prev]);
    }
  };

  const runConsoleCmd = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = consoleInput.trim();
    if (!raw) return;
    const cmd = raw.toLowerCase();
    const next: ConsoleEntry[] = [{ kind: 'cmd', text: `> ${raw}` }];

    if (cmd === 'clear') {
      setConsoleLogs([]);
      setConsoleInput('');
      return;
    } else if (cmd === 'help') {
      next.push({ kind: 'out', text: 'Commands: help, era, version, whoami, dino, dark, offline, matrix, clear' });
    } else if (cmd === 'era') {
      next.push({ kind: 'out', text: `Active era skin: Windows ${era}${isWin8 ? ` (${win8Edition})` : ''} · Tab: ${activeTab.url}` });
    } else if (cmd === 'version') {
      next.push({ kind: 'out', text: 'Windows Museum · Collector\'s Edition — Modern Multi-Tab Engine (Phase 4D-1)' });
    } else if (cmd === 'whoami') {
      next.push({ kind: 'out', text: userProfile?.displayName || 'Time Traveler' });
    } else if (cmd === 'dino') {
      navigate('chrome://dino');
      next.push({ kind: 'out', text: 'Launched chrome://dino' });
    } else if (cmd === 'dark') {
      setExtensions((prev) => ({ ...prev, darkReader: !prev.darkReader }));
      next.push({ kind: 'out', text: `Dark Reader toggled ${!extensions.darkReader ? 'ON' : 'OFF'}` });
    } else if (cmd === 'offline') {
      setNetwork((n) => (n === 'offline' ? 'fiber' : 'offline'));
      next.push({ kind: 'out', text: 'Network profile toggled' });
    } else if (cmd === 'matrix') {
      next.push({ kind: 'matrix', text: '01010111 01001001 01001110 01000100 01001111 01010111 01010011 — WAKE UP, NEO.' });
    } else {
      next.push({ kind: 'out', text: `Unknown command "${raw}". Type "help".` });
    }

    setConsoleLogs((prev) => [...prev.slice(-24), ...next]);
    setConsoleInput('');
  };

  const sslInfo = getSslInfoForUrl(activeTab.url, activeTab.siteId);
  const isBookmarked = bookmarks.some((b) => b.url === activeTab.url);
  const isDarkChrome = incognito || darkMode || isVista;
  const activeMeta = getModernSiteMeta(activeTab.siteId);

  // Era-Specific Chrome Styling
  const chromeStyle: React.CSSProperties = incognito
    ? { background: 'linear-gradient(180deg, #27223B 0%, #171326 100%)', color: '#F3E8FF', borderBottom: '1px solid #6D28D9' }
    : isVista
      ? { background: 'linear-gradient(180deg, rgba(15,28,44,0.92) 0%, rgba(7,15,25,0.96) 100%)', color: '#E2E8F0', borderBottom: '1px solid rgba(56,189,248,0.35)', backdropFilter: 'blur(12px)' }
      : isWin7
        ? { background: 'linear-gradient(180deg, rgba(212,235,255,0.94) 0%, rgba(169,208,245,0.92) 100%)', color: '#0F172A', borderBottom: '1px solid #6894C0', backdropFilter: 'blur(14px)' }
        : isWin8
          ? { background: darkMode ? '#1B1B1B' : '#F3F3F3', color: darkMode ? '#FFFFFF' : '#000000', borderBottom: '2px solid #00ADEF' }
          : isWin11
            ? { background: darkMode ? 'rgba(26,32,48,0.94)' : 'rgba(241,245,250,0.94)', color: darkMode ? '#F1F5F9' : '#0F172A', borderBottom: darkMode ? '1px solid rgba(255,255,255,0.12)' : '1px solid #CBD5E1', backdropFilter: 'blur(18px)' }
            : { background: darkMode ? '#202124' : '#DEE1E6', color: darkMode ? '#E8EAED' : '#202124', borderBottom: darkMode ? '1px solid #3C4043' : '1px solid #BDC1C6' };

  const renderClassicBridge = () => {
    const cProps: ClassicSiteRenderProps = {
      url: activeTab.url,
      siteId: activeTab.classicSiteId ?? 'google03',
      query: activeTab.query,
      era: 'xp',
      win9xEdition: '98',
      xpTheme: 'Luna Blue',
      lang,
      isMuted,
      navigate: (u) => navigate(u),
      triggerPopupTest: () => {
        setExtensions((prev) => ({ ...prev, blockedCount: prev.blockedCount + 1 }));
      },
      onLaunchApp,
      userProfile,
    };

    const body = (() => {
      switch (activeTab.classicSiteId) {
        case 'bbs85':
          return <Bbs1985Site {...cProps} />;
        case 'cern93':
          return <Cern1993Site {...cProps} />;
        case 'yahoo98':
          return <Yahoo1998Site {...cProps} />;
        case 'geocities99':
          return <GeoCities1999Site {...cProps} />;
        case 'hotmail02':
          return <Hotmail2002Site {...cProps} />;
        case 'download04':
          return <Download2004Site {...cProps} />;
        case 'google03':
        default:
          return <Google2003Site {...cProps} />;
      }
    })();

    return (
      <div className="min-h-full flex flex-col">
        <div className="px-3 py-1 bg-amber-100 border-b border-amber-300 text-amber-950 text-[10.5px] flex items-center justify-between gap-2 flex-wrap">
          <span>
            {isFa
              ? 'در حال نمایش آرشیو وب کلاسیک (۱۹۸۵–۲۰۰۶) درون مرورگر مدرن'
              : 'Viewing Classic Archive (1985–2006) inside Modern Browser'}
          </span>
          <button
            type="button"
            onClick={() => navigate('about:newtab')}
            className="underline font-bold cursor-pointer bg-transparent border-0 p-0 text-amber-950"
          >
            New Tab
          </button>
        </div>
        <div className="flex-1">{body}</div>
      </div>
    );
  };

  const renderViewportContent = () => {
    if (network === 'offline') {
      return (
        <DinoRunnerGame
          lang={lang}
          isMuted={isMuted}
          offlineBanner
          onRetryOnline={() => setNetwork('fiber')}
        />
      );
    }

    const commonProps = {
      url: activeTab.url,
      siteId: activeTab.siteId,
      query: activeTab.query,
      era,
      win8Edition,
      darkMode: darkMode || incognito || extensions.darkReader,
      lang,
      isMuted,
      navigate,
      onLaunchApp,
      userProfile,
    };

    const PluginSite = siteRenderers?.[activeTab.siteId];
    if (PluginSite) return <PluginSite {...commonProps} />;

    switch (activeTab.siteId) {
      case 'dino':
        return <DinoRunnerGame lang={lang} isMuted={isMuted} />;
      case 'newtab':
        return <NewTabSpeedDialPage {...commonProps} />;
      case 'classic_bridge':
        return renderClassicBridge();
      case 'youtube09':
        return <YouTube2009Site {...commonProps} />;
      case 'facebook09':
        return <Facebook2009Site {...commonProps} />;
      case 'wikipedia10':
        return <Wikipedia2010Site {...commonProps} />;
      case 'twitter11':
        return <Twitter2011Site {...commonProps} />;
      case 'instagram20':
        return <InstagramSite {...commonProps} />;
      case 'github25':
        return <GitHubSite {...commonProps} />;
      case 'aistudio26':
        return <AiStudio2026Site {...commonProps} />;
      default:
        return <ModernSitePreviewStub {...commonProps} />;
    }
  };

  const tabStripContent = (
    <div
      className={`flex items-center gap-1 overflow-x-auto scrollbar-none ${
        verticalTabs && isWin11 ? 'flex-col items-stretch w-40 shrink-0 p-1.5 border-r border-slate-500/25 overflow-y-auto' : 'px-2 pt-1.5 pb-0.5'
      }`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab.id;
        return (
          <div
            key={tab.id}
            onClick={() => setActiveTabId(tab.id)}
            role="tab"
            aria-selected={active}
            className={`group flex items-center gap-1.5 px-2.5 py-1 text-[11px] cursor-pointer transition-all min-w-[96px] ${
              verticalTabs && isWin11 ? 'w-full' : 'max-w-[168px] shrink-0'
            } ${
              isWin8
                ? 'rounded-none border-b-2'
                : isWin11
                  ? 'rounded-lg border'
                  : 'rounded-t-lg border border-b-0'
            }`}
            style={{
              background: active
                ? incognito
                  ? '#3B2F63'
                  : isVista
                    ? 'rgba(255,255,255,0.16)'
                    : isWin11
                      ? darkMode
                        ? 'rgba(255,255,255,0.14)'
                        : '#FFFFFF'
                      : isDarkChrome
                        ? '#323639'
                        : '#FFFFFF'
                : 'transparent',
              borderColor: active
                ? isWin7 && tab.groupColor
                  ? tab.groupColor
                  : isWin8
                    ? '#00ADEF'
                    : isDarkChrome
                      ? 'rgba(255,255,255,0.2)'
                      : 'rgba(15,23,42,0.18)'
                : isWin7 && tab.groupColor
                  ? `${tab.groupColor}88`
                  : 'transparent',
              boxShadow: isWin7 && tab.groupColor ? `inset 0 2px 0 ${tab.groupColor}` : undefined,
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                background: tab.groupColor ?? (active ? '#0EA5E9' : '#94A3B8'),
              }}
            />
            <span className="truncate flex-1 font-medium">{tab.title}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              aria-label="Close tab"
              className="w-4 h-4 rounded-full hover:bg-black/15 flex items-center justify-center text-[11px] opacity-65 hover:opacity-100 cursor-pointer shrink-0"
            >
              ×
            </button>
          </div>
        );
      })}
      {tabs.length < 6 && (
        <button
          type="button"
          onClick={() => openNewTab('about:newtab')}
          aria-label="New tab"
          className="w-6 h-6 rounded-full hover:bg-black/15 flex items-center justify-center text-sm font-bold cursor-pointer shrink-0"
        >
          +
        </button>
      )}
    </div>
  );

  return (
    <div
      className="relative flex flex-col w-full h-full overflow-hidden text-[11.5px]"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
          e.preventDefault();
          e.stopPropagation();
          setFindOpen(true);
        } else if (e.key === 'Escape' && findOpen) {
          setFindOpen(false);
        }
      }}
      style={{
        fontFamily: isWin8 || isWin10 || isWin11 ? '"Segoe UI", Tahoma, Arial, sans-serif' : 'Tahoma, Arial, sans-serif',
      }}
    >
      {/* Top Era-Authentic Modern Browser Chrome */}
      <div className="relative shrink-0 select-none" style={chromeStyle}>
        {(!verticalTabs || !isWin11) && tabStripContent}

        {/* Toolbar / Omnibox Row */}
        <div className="flex items-center gap-1.5 px-2 py-1.5 overflow-x-auto scrollbar-none">
          {/* Nav Buttons (Era-Styled!) */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={activeTab.historyIndex <= 0}
              onClick={goBack}
              aria-label="Back"
              className={`flex items-center justify-center disabled:opacity-35 cursor-pointer font-bold ${
                isVista
                  ? 'w-7 h-7 rounded-full bg-gradient-to-b from-teal-400 to-emerald-700 text-white border border-teal-200/70 shadow'
                  : isWin7
                    ? 'w-7 h-7 rounded-full bg-gradient-to-b from-sky-300 to-blue-600 text-white border border-white/80 shadow'
                    : isWin8
                      ? 'w-7 h-7 rounded-full border-2 border-current'
                      : 'w-6 h-6 rounded hover:bg-black/10'
              }`}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 8H3M7.5 3.5L3 8l4.5 4.5" /></svg>
            </button>
            <button
              type="button"
              disabled={activeTab.historyIndex >= activeTab.history.length - 1}
              onClick={goForward}
              aria-label="Forward"
              className={`flex items-center justify-center disabled:opacity-35 cursor-pointer font-bold ${
                isVista || isWin7
                  ? 'w-6 h-6 rounded-full bg-white/25 border border-white/50'
                  : isWin8
                    ? 'w-7 h-7 rounded-full border-2 border-current'
                    : 'w-6 h-6 rounded hover:bg-black/10'
              }`}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M8.5 3.5L13 8l-4.5 4.5" /></svg>
            </button>
            <button
              type="button"
              onClick={() => triggerLoadBar(network)}
              aria-label="Reload"
              className="w-6 h-6 rounded hover:bg-black/10 flex items-center justify-center cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9L13.5 5.5" /><path d="M13.5 2.5v3h-3" /></svg>
            </button>
          </div>

          {/* Omnibox / Address Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate(addressText);
            }}
            className={`relative flex-1 min-w-[140px] flex items-center gap-1.5 px-2 py-1 border ${
              isWin8 ? 'rounded-none' : isWin10 || isWin11 ? 'rounded-full' : 'rounded'
            } ${
              isDarkChrome
                ? 'bg-black/35 border-white/20 text-white'
                : 'bg-white border-slate-300 text-slate-900 shadow-inner'
            }`}
          >
            {/* Clickable SSL Padlock */}
            <button
              type="button"
              onClick={() => setSslOpen((v) => !v)}
              title="Inspect SSL Certificate"
              aria-label="SSL Certificate Info"
              className="shrink-0 cursor-pointer bg-transparent border-0 p-0 flex items-center"
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke={sslInfo.secure ? '#16A34A' : '#D97706'} strokeWidth="1.8">
                <rect x="3" y="7" width="10" height="7" rx="1.5" />
                <path d="M5 7V5a3 3 0 0 1 6 0v2" />
              </svg>
            </button>
            <input
              type="text"
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              aria-label="Address bar"
              className="flex-1 min-w-0 bg-transparent focus:outline-none text-[11px]"
            />
            <button
              type="button"
              onClick={toggleBookmark}
              title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Page'}
              aria-label="Bookmark"
              className="shrink-0 cursor-pointer bg-transparent border-0 p-0 flex items-center justify-center"
              style={{ color: isBookmarked ? '#F59E0B' : undefined }}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 1.6l1.9 4 4.4.6-3.2 3.1.8 4.4L8 11.6l-3.9 2.1.8-4.4L1.7 6.2l4.4-.6L8 1.6Z" />
              </svg>
            </button>
          </form>

          {/* Vista Separate Instant Search Box */}
          {isVista && !compactMobile && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchBoxText.trim()) navigate(searchBoxText.trim());
              }}
              className="hidden sm:flex items-center px-2 py-1 rounded bg-white/90 text-black text-[10.5px] w-36 border border-slate-400"
            >
              <input
                type="text"
                value={searchBoxText}
                onChange={(e) => setSearchBoxText(e.target.value)}
                placeholder="Live Search..."
                className="w-full bg-transparent focus:outline-none"
              />
            </form>
          )}

          {/* Extensions & Era Controls */}
          <div className="flex items-center gap-1 shrink-0 text-[10px]">
            {isWin8 && (
              <button
                type="button"
                onClick={() => setReadingView((v) => !v)}
                className={`px-2 py-1 border font-semibold cursor-pointer ${
                  readingView ? 'bg-[#00ADEF] text-white border-[#00ADEF]' : 'border-current/30'
                }`}
              >
                {readingView ? 'Exit Read' : 'Read'}
              </button>
            )}

            {isWin11 && (
              <button
                type="button"
                onClick={() => setVerticalTabs((v) => !v)}
                title="Toggle Vertical Tabs"
                aria-label="Toggle Vertical Tabs"
                className={`px-2 py-1 rounded-md border font-semibold cursor-pointer flex items-center justify-center ${
                  verticalTabs ? 'bg-sky-500/25 border-sky-400 text-sky-500' : 'border-slate-500/30'
                }`}
              >
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
                  <path d="M6 2.5v11" />
                </svg>
              </button>
            )}

            {/* Era-Distinct Icon Toolbar Buttons */}
            {/* AdBlock Shield */}
            <button
              type="button"
              onClick={() => setExtensions((p) => ({ ...p, adBlock: !p.adBlock }))}
              title={`AdBlock ${extensions.adBlock ? 'ON' : 'OFF'} (${extensions.blockedCount} blocked)`}
              aria-label="AdBlock"
              className={`relative h-6 px-1.5 flex items-center gap-1 cursor-pointer border ${
                isWin8 ? 'rounded-none' : isWin11 ? 'rounded-md' : 'rounded'
              } ${
                extensions.adBlock
                  ? isVista || isWin7
                    ? 'bg-gradient-to-b from-rose-500/90 to-red-700/90 border-white/40 text-white'
                    : 'bg-red-600/90 border-red-400 text-white'
                  : 'border-current/20 opacity-60'
              }`}
            >
              <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5l5.5 2.2v4.1c0 3.3-2.3 6.2-5.5 7.2C4.8 14 2.5 11.1 2.5 7.8V3.7L8 1.5Z" /></svg>
              {extensions.adBlock && <span className="text-[9px] font-mono font-bold">{extensions.blockedCount}</span>}
            </button>

            {/* Dark Reader */}
            <button
              type="button"
              onClick={() => setExtensions((p) => ({ ...p, darkReader: !p.darkReader }))}
              title="Toggle Dark Reader Extension"
              aria-label="Toggle Dark Reader Extension"
              className={`w-6 h-6 flex items-center justify-center border cursor-pointer ${
                isWin8 ? 'rounded-none' : isWin11 ? 'rounded-md' : 'rounded'
              } ${extensions.darkReader ? 'bg-indigo-600 border-indigo-400 text-white' : 'border-current/20 hover:bg-current/10'}`}
            >
              {extensions.darkReader ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" /></svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></svg>
              )}
            </button>

            {/* InPrivate / Incognito Icon */}
            <button
              type="button"
              onClick={() => setIncognito((v) => !v)}
              title="Toggle InPrivate / Incognito Mode"
              aria-label="InPrivate"
              className={`w-6 h-6 flex items-center justify-center border cursor-pointer ${
                isWin8 ? 'rounded-none' : isWin11 ? 'rounded-md' : 'rounded'
              } ${incognito ? 'bg-violet-700 border-violet-300 text-white' : 'border-current/20 hover:bg-current/10'}`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M2 12h20M5 12l2-6h10l2 6" /><circle cx="8.5" cy="16.5" r="2.5" /><circle cx="15.5" cy="16.5" r="2.5" /><path d="M11 16.5h2" /></svg>
            </button>

            {/* Find in Page (Ctrl+F) */}
            <button
              type="button"
              onClick={() => setFindOpen((v) => !v)}
              title="Find in Page (Ctrl+F)"
              aria-label="Find in Page"
              className={`w-6 h-6 flex items-center justify-center border cursor-pointer ${
                isWin8 ? 'rounded-none' : isWin11 ? 'rounded-md' : 'rounded'
              } ${findOpen ? 'bg-amber-400 text-black border-amber-500' : 'border-current/20 hover:bg-current/10'}`}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" strokeLinecap="round" /></svg>
            </button>

            {/* Save Page (.html) to C:\Downloads */}
            <button
              type="button"
              data-testid="modern-save-html-btn"
              onClick={handleSaveCurrentPage}
              title={isFa ? 'ذخیره صفحه در C:\\Downloads' : 'Save Page (.html) to C:\\Downloads'}
              aria-label="Save Page"
              className={`w-6 h-6 flex items-center justify-center border cursor-pointer ${
                isWin8 ? 'rounded-none' : isWin11 ? 'rounded-md' : 'rounded'
              } border-current/20 hover:bg-current/10`}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2.5v7.5M5 7l3 3 3-3M2.5 12.5h11" /></svg>
            </button>

            {/* History Clock Icon */}
            <button
              type="button"
              onClick={() => {
                setHistoryOpen((v) => !v);
                setSslOpen(false);
              }}
              title={isFa ? 'تاریخچه مرور' : 'Session History'}
              aria-label="Session History"
              className={`w-6 h-6 flex items-center justify-center border cursor-pointer ${
                isWin8 ? 'rounded-none' : isWin11 ? 'rounded-md' : 'rounded'
              } ${historyOpen ? 'bg-amber-500/85 border-amber-300 text-black' : 'border-current/20 hover:bg-current/10'}`}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="5.5" /><path d="M8 4.8v3.4l2.2 1.3" /></svg>
            </button>

            {/* DevTools Code Icon */}
            <button
              type="button"
              onClick={() => setDevToolsOpen((v) => !v)}
              title="Toggle DevTools"
              aria-label="DevTools"
              className={`w-6 h-6 flex items-center justify-center border cursor-pointer ${
                isWin8 ? 'rounded-none' : isWin11 ? 'rounded-md' : 'rounded'
              } ${devToolsOpen ? 'bg-sky-600 border-sky-300 text-white' : 'border-current/20 hover:bg-current/10'}`}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5" /></svg>
            </button>

            {/* Win11 Museum Curator Sidebar */}
            {isWin11 && (
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="px-2 py-1 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold cursor-pointer"
              >
                {isFa ? 'دستیار' : 'Curator'}
              </button>
            )}
          </div>
        </div>

        {/* Bookmarks Bar + Network + Zoom Strip */}
        <div
          className={`flex items-center justify-between gap-2 px-2 py-0.5 text-[10px] border-t overflow-x-auto scrollbar-none ${
            isDarkChrome ? 'border-white/10' : 'border-slate-300/70'
          }`}
        >
          <div className="flex items-center gap-1.5 shrink-0">
            {bookmarks.slice(0, compactMobile ? 4 : 7).map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => navigate(bm.url)}
                className="px-1.5 py-0.5 rounded hover:bg-black/10 cursor-pointer whitespace-nowrap"
              >
                {bm.title}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <select
              value={network}
              onChange={(e) => setNetwork(e.target.value as NetworkProfile)}
              aria-label="Network Speed"
              className={`px-1 py-0.5 rounded border text-[9.5px] cursor-pointer ${
                network === 'offline'
                  ? 'bg-rose-600 text-white border-rose-400 font-bold'
                  : isDarkChrome
                    ? 'bg-slate-800 text-white border-white/20'
                    : 'bg-white text-black border-slate-300'
              }`}
            >
              <option value="fiber">Fiber</option>
              <option value="4g">4G</option>
              <option value="3g">3G</option>
              <option value="offline">Offline</option>
            </select>
            {([75, 100, 125] as const).map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom(z)}
                className={`px-1 py-0.5 rounded cursor-pointer text-[9.5px] ${
                  zoom === z ? 'bg-sky-500 text-white font-bold' : 'opacity-70 hover:opacity-100'
                }`}
              >
                {z}%
              </button>
            ))}
          </div>
        </div>

        {/* Progress Bar */}
        {loading && (
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-transparent overflow-hidden">
            <div className="h-full bg-sky-500 transition-all duration-150" style={{ width: `${loadingPct}%` }} />
          </div>
        )}

        {/* SSL Certificate Inspector Popover */}
        {sslOpen && (
          <div className="absolute left-3 top-20 z-[95] w-72 max-w-[90vw] p-3 rounded-lg bg-[#0F172A] text-slate-100 border border-sky-400/50 shadow-2xl text-[11px] space-y-1">
            <div className="flex justify-between font-bold text-emerald-300 border-b border-white/10 pb-1">
              <span>{sslInfo.secure ? 'Connection is secure' : 'Historical HTTP (Unencrypted)'}</span>
              <button type="button" onClick={() => setSslOpen(false)} className="cursor-pointer">×</button>
            </div>
            <div><strong>Issued To:</strong> {sslInfo.issuedTo}</div>
            <div><strong>Issued By:</strong> {sslInfo.issuedBy}</div>
            <div><strong>Protocol:</strong> {sslInfo.protocol}</div>
            <div><strong>Cipher:</strong> <span className="font-mono text-[10px]">{sslInfo.cipher}</span></div>
            <div><strong>Valid:</strong> {sslInfo.validPeriod}</div>
          </div>
        )}

        {/* Session History Popover Drawer */}
        {historyOpen && (
          <div className="absolute right-3 top-20 z-[95] w-72 max-w-[90vw] p-3 rounded-lg bg-[#0F172A] text-slate-100 border border-amber-400/50 shadow-2xl text-[11px] space-y-2">
            <div className="flex justify-between items-center font-bold text-amber-300 border-b border-white/10 pb-1">
              <span>{isFa ? 'تاریخچه و دانلودها' : 'Session History'}</span>
              <div className="flex gap-2">
                {sessionHistory.length > 0 && (
                  <button type="button" onClick={() => setSessionHistory([])} className="text-[10px] text-rose-300 cursor-pointer">
                    Clear
                  </button>
                )}
                <button type="button" onClick={() => setHistoryOpen(false)} className="cursor-pointer">×</button>
              </div>
            </div>
            <div className="max-h-52 overflow-y-auto space-y-1">
              {sessionHistory.length === 0 ? (
                <div className="opacity-65 text-[10.5px]">
                  {isFa ? 'هنوز صفحه‌ای در این نشست باز نشده.' : 'No visited pages recorded yet.'}
                </div>
              ) : (
                sessionHistory.map((h, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 px-1.5 py-1 rounded bg-white/5 hover:bg-white/10">
                    <button
                      type="button"
                      onClick={() => navigate(h.url)}
                      className="min-w-0 flex-1 text-left truncate cursor-pointer bg-transparent border-0 p-0 text-sky-200"
                    >
                      {h.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(h.url, true)}
                      title="Open in new tab"
                      className="text-[9.5px] px-1 rounded bg-white/10 cursor-pointer shrink-0"
                    >
                      +Tab
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area (+ Optional Vertical Tabs + Optional Win11 Curator Sidebar) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {verticalTabs && isWin11 && (
          <div className={darkMode ? 'bg-[#161B26] text-slate-100 flex' : 'bg-[#EEF2F7] text-slate-900 flex'}>
            {tabStripContent}
          </div>
        )}

        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          {findOpen && (
            <div className={`shrink-0 flex items-center gap-2 px-3 py-1.5 border-b text-[11px] ${isDarkChrome ? 'bg-[#1E293B] border-sky-500/40 text-white' : 'bg-[#FFFBEB] border-amber-400 text-slate-900'}`}>
              <span className="font-bold">Find:</span>
              <input
                autoFocus
                value={findQuery}
                onChange={(e) => { setFindQuery(e.target.value); setFindIdx(0); }}
                onKeyDown={(e) => { if (e.key === 'Enter') setFindIdx((i) => i + 1); }}
                placeholder="Find on page..."
                className="w-44 px-2 py-0.5 border border-slate-400 bg-white text-black outline-none text-[11px]"
              />
              <span className="font-mono text-[10px] opacity-75">
                {findQuery.trim() ? `${findMatches.length > 0 ? ((findIdx % findMatches.length) + 1) : 0} / ${findMatches.length}` : '0 / 0'}
              </span>
              <button type="button" onClick={() => setFindIdx((i) => i - 1)} className="px-1.5 py-0.5 border border-current/25 cursor-pointer">Prev</button>
              <button type="button" onClick={() => setFindIdx((i) => i + 1)} className="px-1.5 py-0.5 border border-current/25 cursor-pointer">Next</button>
              <button type="button" onClick={() => setFindOpen(false)} className="ml-auto px-1.5 font-bold cursor-pointer">Close</button>
            </div>
          )}
          <div
            ref={viewportRef}
            className="flex-1 min-h-0 overflow-auto"
            style={{
              background: readingView ? '#FBF0D9' : extensions.darkReader ? '#121826' : '#FFFFFF',
              filter:
                extensions.darkReader && activeTab.siteId !== 'newtab'
                  ? 'invert(0.88) hue-rotate(180deg)'
                  : undefined,
            }}
          >
            <div
              className={readingView ? 'max-w-xl mx-auto my-4 p-5 bg-[#FFFDF5] shadow border border-[#E5D5B5]' : 'min-h-full'}
              style={{ fontSize: `${zoom}%` }}
            >
              {renderViewportContent()}
            </div>
          </div>

          {/* Animated Real VFS C:\Downloads Shelf */}
          {downloads.length > 0 && (
            <div data-testid="modern-downloads-shelf" className={`shrink-0 flex items-center gap-2 px-3 py-1.5 border-t text-[11px] overflow-x-auto ${isDarkChrome ? 'bg-[#0F172A] border-sky-400/30 text-slate-100' : 'bg-[#EFF6FF] border-sky-200 text-slate-900'}`}>
              <span className="font-bold shrink-0 text-sky-600 dark:text-sky-300">C:\Downloads</span>
              {downloads.map((d) => (
                <div key={d.id} className={`flex items-center gap-2 px-2.5 py-1 border shrink-0 ${isWin8 ? 'rounded-none' : 'rounded-lg'} ${isDarkChrome ? 'bg-white/8 border-white/15' : 'bg-white border-slate-300 shadow-xs'}`}>
                  <span className="font-semibold truncate max-w-[140px]">{d.fileName}</span>
                  <span className="text-[9.5px] opacity-65">{d.sizeLabel}</span>
                  <button type="button" onClick={() => { const n = useVFS.getState().nodes[d.nodeId]; if (n) openNode(n); }} className="text-sky-500 hover:underline font-semibold cursor-pointer">Open</button>
                  <button type="button" onClick={() => useWindowManager.getState().open('explorer', { folderId: d.folderId })} className="text-sky-500 hover:underline font-semibold cursor-pointer">Folder</button>
                </div>
              ))}
              <button type="button" onClick={() => setDownloads([])} className="ml-auto px-2 py-0.5 text-[10px] opacity-75 hover:opacity-100 cursor-pointer">Dismiss</button>
            </div>
          )}

          {/* Collapsible Live Mini-DevTools Drawer */}
          {devToolsOpen && (
            <div className="shrink-0 h-44 flex flex-col bg-[#0F172A] text-slate-100 border-t-2 border-sky-500 font-mono text-[10.5px]">
              <div className="flex items-center justify-between px-2.5 py-1 bg-[#1E293B] border-b border-white/10">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDevToolsTab('elements')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      devToolsTab === 'elements' ? 'bg-sky-600 text-white font-bold' : 'text-slate-300'
                    }`}
                  >
                    Elements
                  </button>
                  <button
                    type="button"
                    onClick={() => setDevToolsTab('console')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      devToolsTab === 'console' ? 'bg-sky-600 text-white font-bold' : 'text-slate-300'
                    }`}
                  >
                    Console
                  </button>
                </div>
                <button type="button" onClick={() => setDevToolsOpen(false)} className="cursor-pointer font-bold px-1">×</button>
              </div>
              {devToolsTab === 'elements' ? (
                <div className="flex-1 overflow-auto p-2.5 space-y-0.5 text-sky-200">
                  <div>&lt;html data-era=&quot;{era}&quot; data-zoom=&quot;{zoom}%&quot;&gt;</div>
                  <div className="pl-3">&lt;head&gt; &lt;title&gt;{activeTab.title}&lt;/title&gt; &lt;/head&gt;</div>
                  <div className="pl-3">&lt;body data-network=&quot;{network}&quot; data-dark-reader=&quot;{String(extensions.darkReader)}&quot;&gt;</div>
                  <div className="pl-6 text-emerald-300">&lt;museum-site id=&quot;{activeTab.siteId}&quot; url=&quot;{activeTab.url}&quot; /&gt;</div>
                  <div className="pl-3">&lt;/body&gt;</div>
                  <div>&lt;/html&gt;</div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="flex-1 overflow-auto p-2 space-y-1">
                    {consoleLogs.map((l, i) => (
                      <div
                        key={i}
                        className={
                          l.kind === 'cmd'
                            ? 'text-sky-300'
                            : l.kind === 'matrix'
                              ? 'text-emerald-400 font-bold'
                              : l.kind === 'info'
                                ? 'text-slate-400'
                                : 'text-white'
                        }
                      >
                        {l.text}
                      </div>
                    ))}
                  </div>
                  <form onSubmit={runConsoleCmd} className="flex items-center gap-1.5 px-2 py-1 border-t border-white/10 bg-black/40">
                    <span className="text-sky-400 font-bold">&gt;</span>
                    <input
                      type="text"
                      value={consoleInput}
                      onChange={(e) => setConsoleInput(e.target.value)}
                      placeholder="help, era, version, whoami, dino, dark, offline, matrix, clear"
                      className="flex-1 min-w-0 bg-transparent text-white focus:outline-none"
                    />
                  </form>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Win11 Fluent Museum Curator Sidebar */}
        {isWin11 && sidebarOpen && (
          <aside className="w-60 max-w-[75vw] shrink-0 border-l border-slate-500/25 bg-[#0B1222]/96 text-slate-100 p-3 flex flex-col gap-3 overflow-y-auto text-[11px]">
            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
              <span className="font-extrabold text-sky-300">
                {isFa ? 'راهنمای هوشمند موزه' : 'Museum Curator'}
              </span>
              <button type="button" onClick={() => setSidebarOpen(false)} className="cursor-pointer font-bold">×</button>
            </div>
            <p className="text-slate-300 leading-relaxed">{getEraCuratorSummary(era, lang)}</p>
            {activeMeta && (
              <div className="p-2 rounded-lg bg-white/5 border border-white/10 space-y-1">
                <div className="font-bold text-white">{isFa ? activeMeta.titleFa : activeMeta.title}</div>
                <p className="text-[10.5px] text-slate-300">{isFa ? activeMeta.curatorNoteFa : activeMeta.curatorNoteEn}</p>
                <div className="text-[9.5px] font-mono text-sky-300">{activeMeta.techStack}</div>
              </div>
            )}
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Modern Sites</div>
              {MODERN_SITES_CATALOG.slice(0, 5).map((s) => (
                <button key={s.id} type="button" onClick={() => navigate(s.url)} className="w-full text-left px-2 py-1 rounded bg-white/5 hover:bg-white/15 cursor-pointer truncate">
                  {s.title.split('—')[0]}
                </button>
              ))}
              <div className="text-[10px] font-bold text-slate-400 uppercase pt-1.5">Classic Archive</div>
              {CLASSIC_SITES_CATALOG.slice(0, 4).map((c) => (
                <button key={c.id} type="button" onClick={() => navigate(c.url)} className="w-full text-left px-2 py-1 rounded bg-white/5 hover:bg-white/15 cursor-pointer truncate">
                  {c.title}
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
