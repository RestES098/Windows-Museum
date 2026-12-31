import React, { useEffect, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { useRealismStore } from '../../components/realismStore';
import { ERA_THEME_VARIANTS } from '../../eras';
import { EraIcon } from '../../eras/icons';
import { useEraSetting, useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { useWindowManager } from '../../kernel/windowManager';
import { BrowserChromeStatus, BrowserChromeTop } from './BrowserChrome';
import {
  AltaVista1998Site,
  Cern1991Site,
  GeoCities1998Site,
  Msn1999Site,
  Netscape1994Site,
  Yahoo1998Site,
} from './sites/Sites90s';
import {
  Google2003Site,
  Hotmail2004Site,
  Miniclip2004Site,
  MySpace2005Site,
  Wikipedia2004Site,
} from './sites/SitesXP';
import {
  Bing2009Site,
  BrowserError404Page,
  EdgeModernNewTab,
  Facebook2009Site,
  GitHubSimRepoSite,
  MsnMetro2012Site,
  Twitter2009Site,
  YouTube2009Site,
} from './sites/SitesVistaTo11';
import { BrowserTab, defaultUrlForEra, SITE_CATALOG, SiteViewportProps } from './types';

function renderSiteByUrl(props: SiteViewportProps): React.ReactElement {
  const lower = props.url.toLowerCase();
  if (lower.includes('cern.ch')) return <Cern1991Site {...props} />;
  if (lower.includes('netscape.com')) return <Netscape1994Site {...props} />;
  if (lower.includes('geocities.com')) return <GeoCities1998Site {...props} />;
  if (lower.includes('yahoo.com') || lower.includes('yahoo1998')) return <Yahoo1998Site {...props} />;
  if (lower.includes('metro.msn.com')) return <MsnMetro2012Site {...props} />;
  if (lower.includes('msn.com')) return <Msn1999Site {...props} />;
  if (lower.includes('altavista.com')) return <AltaVista1998Site {...props} />;
  if (lower.includes('google.com') || lower.includes('google2003')) return <Google2003Site {...props} />;
  if (lower.includes('hotmail.com')) return <Hotmail2004Site {...props} />;
  if (lower.includes('myspace.com')) return <MySpace2005Site {...props} />;
  if (lower.includes('wikipedia.org')) return <Wikipedia2004Site {...props} />;
  if (lower.includes('miniclip.com')) return <Miniclip2004Site {...props} />;
  if (lower.includes('youtube.com') || lower.includes('youtube2009')) return <YouTube2009Site {...props} />;
  if (lower.includes('facebook.com')) return <Facebook2009Site {...props} />;
  if (lower.includes('twitter.com')) return <Twitter2009Site {...props} />;
  if (lower.includes('bing.com')) return <Bing2009Site {...props} />;
  if (lower.includes('github.com/windows-evolution-sim')) return <GitHubSimRepoSite {...props} />;
  if (lower === 'edge://newtab' || lower.includes('edge.bing.modern')) return <EdgeModernNewTab {...props} />;
  return <BrowserError404Page {...props} />;
}

let dialUpConnectedThisSession = false;

export const EraWebBrowser: React.FC = () => {
  const era = useSystem((s) => s.era);
  const userName = useRealismStore((s) => s.userName);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);
  const aeroGlassTint = useRealismStore((s) => s.aeroGlassTint);
  const aeroGlassAlpha = useRealismStore((s) => s.aeroGlassAlpha);

  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const [themeVariant] = useEraSetting(era, 'ThemeVariant', ERA_THEME_VARIANTS[era][0] ?? 'Default');

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [
    { id: 't1', history: [defaultUrlForEra(era)], idx: 0 },
  ]);
  const [activeTabId, setActiveTabId] = useState('t1');
  const [visitedUrls, setVisitedUrls] = useState<string[]>(() => [defaultUrlForEra(era)]);
  const [reloadSeed, setReloadSeed] = useState(0);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const currentUrl = activeTab.history[activeTab.idx] ?? defaultUrlForEra(era);

  const [addressDraft, setAddressDraft] = useState(currentUrl);
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState('Done');
  const [scanReveal, setScanReveal] = useState(100);
  const [zoom, setZoom] = useState(100);

  const [popupBannerOpen, setPopupBannerOpen] = useState(true);
  const [retroAdOpen, setRetroAdOpen] = useState(false);
  const [toolbarChaos, setToolbarChaos] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);

  const [dialUpOpen, setDialUpOpen] = useState(() => era === '95' && !dialUpConnectedThisSession);
  const [dialStep, setDialStep] = useState<'idle' | 'dialing' | 'handshake'>('idle');

  useEffect(() => {
    const def = defaultUrlForEra(era);
    setTabs([{ id: 't1', history: [def], idx: 0 }]);
    setActiveTabId('t1');
    setVisitedUrls((prev) => (prev.includes(def) ? prev : [...prev, def]));
    setPopupBannerOpen(true);
    setRetroAdOpen(false);
    setToolbarChaos(false);
    setSidebarOpen(false);
    setCopilotOpen(false);
    setZoom(100);
  }, [era]);

  useEffect(() => {
    setAddressDraft(currentUrl);
    setLoading(true);
    const isSlow = era === '1.0' || era === '3.1' || era === '95';
    setScanReveal(isSlow ? 14 : 60);
    setLoadingStage('Connecting to site...');

    const t1 = window.setTimeout(() => {
      setLoadingStage('Downloading picture...');
    }, 180);

    const interval = window.setInterval(() => {
      setScanReveal((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval);
          setLoading(false);
          setLoadingStage('Done');
          return 100;
        }
        return Math.min(100, prev + (isSlow ? 22 : 40));
      });
    }, isSlow ? 110 : 65);

    return () => {
      window.clearTimeout(t1);
      window.clearInterval(interval);
    };
  }, [currentUrl, era, reloadSeed]);

  const navigate = (raw: string) => {
    let clean = raw.trim();
    if (!clean) return;
    if (!clean.includes('://') && !clean.startsWith('edge://') && !clean.startsWith('about:')) {
      clean = `http://${clean}`;
    }
    setVisitedUrls((prev) => {
      const next = prev.includes(clean) ? prev : [...prev, clean];
      if (next.length >= 2) unlockAchievement('web-time-traveler');
      return next;
    });
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const nextHist = [...t.history.slice(0, t.idx + 1), clean];
        return { ...t, history: nextHist, idx: nextHist.length - 1 };
      }),
    );
  };

  const goBack = () => {
    if (activeTab.idx <= 0) return;
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, idx: t.idx - 1 } : t)),
    );
  };

  const goForward = () => {
    if (activeTab.idx >= activeTab.history.length - 1) return;
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, idx: t.idx + 1 } : t)),
    );
  };

  const addTab = () => {
    const id = `t-${Date.now()}`;
    setTabs((prev) => [...prev, { id, history: [defaultUrlForEra(era)], idx: 0 }]);
    setActiveTabId(id);
  };

  const closeTab = (id: string) => {
    if (tabs.length <= 1) return;
    const filtered = tabs.filter((t) => t.id !== id);
    setTabs(filtered);
    if (activeTabId === id) setActiveTabId(filtered[filtered.length - 1].id);
  };

  const startDialUp = () => {
    if (dialStep !== 'idle') return;
    setDialStep('dialing');
    try {
      soundEngine.unlock();
      soundEngine.playDialUp();
    } catch {
      /* ignore */
    }
    window.setTimeout(() => setDialStep('handshake'), 850);
    window.setTimeout(() => {
      dialUpConnectedThisSession = true;
      setDialUpOpen(false);
      setDialStep('idle');
    }, 1850);
  };

  return (
    <div
      data-testid="era-web-browser"
      className="h-full flex flex-col overflow-hidden relative bg-white text-black text-xs"
    >
      {/* Win 95/98 56k Dial-Up Modal */}
      {dialUpOpen && (
        <div className="absolute inset-0 z-30 bg-black/45 flex items-center justify-center p-4">
          <div className="w-80 bg-[#C0C0C0] text-black border-2 border-white shadow-[4px_4px_0_rgba(0,0,0,0.45)]">
            <div className="px-2.5 py-1 bg-[#000080] text-white font-bold flex items-center justify-between">
              <span>Dial-up Connection</span>
              <button type="button" onClick={() => setDialUpOpen(false)} className="cursor-pointer">×</button>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <EraIcon kind="browser" size={32} era="95" />
                <div>
                  <div className="font-bold">EarthLink 56k V.90</div>
                  <div className="text-[11px] text-neutral-700">
                    {dialStep === 'idle' && 'Click Connect to dial ISP 555-0198.'}
                    {dialStep === 'dialing' && 'Dialing 555-0198...'}
                    {dialStep === 'handshake' && 'Handshaking at 53.3 kbps...'}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={startDialUp}
                  disabled={dialStep !== 'idle'}
                  className="px-3 py-1 bg-[#C0C0C0] border-2 border-white border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer"
                >
                  {dialStep === 'idle' ? 'Connect' : 'Connecting...'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dialUpConnectedThisSession = true;
                    setDialUpOpen(false);
                  }}
                  className="px-3 py-1 bg-[#C0C0C0] border-2 border-white border-r-[#404040] border-b-[#404040] cursor-pointer"
                >
                  Skip
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hilarious 2003 XP Retro Flashing Pop-Up Modal */}
      {retroAdOpen && (
        <div className="absolute inset-0 z-30 bg-black/35 flex items-center justify-center p-4">
          <div className="w-80 bg-gradient-to-br from-yellow-300 via-amber-200 to-lime-300 border-4 border-red-600 shadow-2xl p-4 text-center space-y-2.5 animate-pulse">
            <div className="flex justify-between items-start">
              <span className="px-1.5 py-0.5 bg-red-600 text-white font-black text-[10px]">WIN!!!</span>
              <button
                type="button"
                onClick={() => setRetroAdOpen(false)}
                className="w-5 h-5 bg-white border border-black font-bold cursor-pointer leading-none"
              >
                ×
              </button>
            </div>
            <div className="text-sm font-black text-blue-900">
              CONGRATULATIONS! You are the 1,000,000th Visitor!
            </div>
            <div className="text-xs font-bold text-red-700">
              Click to claim your FREE Nokia 3310 + Crazy Frog Ringtone!!
            </div>
            <button
              type="button"
              onClick={() => setRetroAdOpen(false)}
              className="px-4 py-1.5 bg-emerald-600 text-white font-bold border-2 border-white shadow cursor-pointer"
            >
              CLAIM PRIZE (No Thanks, Close!)
            </button>
          </div>
        </div>
      )}

      <BrowserChromeTop
        era={era}
        tabs={tabs}
        activeTab={activeTab}
        currentUrl={currentUrl}
        addressDraft={addressDraft}
        setAddressDraft={setAddressDraft}
        loading={loading}
        loadingStage={loadingStage}
        zoom={zoom}
        setZoom={setZoom}
        popupBannerOpen={popupBannerOpen}
        onDismissPopupBanner={() => setPopupBannerOpen(false)}
        onTriggerRetroPopup={() => setRetroAdOpen(true)}
        toolbarChaos={toolbarChaos}
        onToggleToolbarChaos={() => setToolbarChaos((c) => !c)}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((s) => !s)}
        darkMode={darkMode}
        themeVariant={themeVariant}
        aeroGlassTint={aeroGlassTint}
        aeroGlassAlpha={aeroGlassAlpha}
        onNavigate={navigate}
        onBack={goBack}
        onForward={goForward}
        onReload={() => setReloadSeed((s) => s + 1)}
        onStop={() => {
          setLoading(false);
          setScanReveal(100);
          setLoadingStage('Stopped');
        }}
        onHome={() => navigate(defaultUrlForEra(era))}
        onSelectTab={setActiveTabId}
        onAddTab={addTab}
        onCloseTab={closeTab}
      />

      {/* Main Content Area + Optional Win 11 Right Edge Sidebar */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        <div className="flex-1 overflow-auto bg-white">
          <div
            style={{
              clipPath: scanReveal < 100 ? `inset(0 0 ${100 - scanReveal}% 0)` : undefined,
              zoom: era === 'vista' || era === '7' ? `${zoom}%` : undefined,
            }}
            className="min-h-full"
          >
            {renderSiteByUrl({
              url: currentUrl,
              era,
              onNavigate: navigate,
              visitedUrls,
              reloadSeed,
              userName,
            })}
          </div>
        </div>

        {/* Windows 11 Edge Sidebar + Copilot Meta-Joke */}
        {era === '11' && sidebarOpen && (
          <aside className="w-56 shrink-0 bg-slate-900 text-slate-100 border-l border-white/15 p-3 flex flex-col gap-3 text-xs select-none overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sky-300">Edge Sidebar</span>
              <button
                type="button"
                onClick={() => setCopilotOpen((c) => !c)}
                className="px-2 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-bold text-[10px] cursor-pointer"
              >
                Copilot
              </button>
            </div>

            {copilotOpen && (
              <div className="p-2.5 rounded-xl bg-indigo-500/20 border border-indigo-400/40 text-[11px] leading-relaxed space-y-1">
                <div className="font-bold text-indigo-200">Copilot AI:</div>
                <p>
                  &ldquo;Wait... I&apos;m an AI assistant living inside a Windows simulator that was built with Vibe Coding by AI?! Let&apos;s explore 1998 Yahoo! together!&rdquo;
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => useWindowManager.getState().open('calculator')}
              className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-left cursor-pointer"
            >
              Quick Calculator Tool
            </button>

            <button
              type="button"
              onClick={() => navigate('edge://newtab')}
              className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-left cursor-pointer"
            >
              Web Time Machine
            </button>

            <div className="space-y-1 pt-1 border-t border-white/10">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Jump to Any Era Site</div>
              {SITE_CATALOG.slice(0, 8).map((s) => (
                <button
                  key={s.url}
                  type="button"
                  onClick={() => navigate(s.url)}
                  className="w-full text-left px-2 py-1 rounded hover:bg-white/10 truncate text-[11px] cursor-pointer"
                >
                  {s.year} • {s.title}
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>

      <BrowserChromeStatus
        era={era}
        loading={loading}
        loadingStage={loadingStage}
        scanReveal={scanReveal}
        zoom={zoom}
        setZoom={setZoom}
      />
    </div>
  );
};
