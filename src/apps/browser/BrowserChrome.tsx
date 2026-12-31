import React from 'react';
import type { EraId } from '../../kernel/types';
import { BrowserTab, getEraBookmarks, getSiteTitle } from './types';

interface BrowserChromeProps {
  era: EraId;
  tabs: BrowserTab[];
  activeTab: BrowserTab;
  currentUrl: string;
  addressDraft: string;
  setAddressDraft: (val: string) => void;
  loading: boolean;
  loadingStage: string;
  zoom: number;
  setZoom: (z: number) => void;
  popupBannerOpen: boolean;
  onDismissPopupBanner: () => void;
  onTriggerRetroPopup: () => void;
  toolbarChaos: boolean;
  onToggleToolbarChaos: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  darkMode: number;
  themeVariant: string;
  aeroGlassTint: string;
  aeroGlassAlpha: number;
  onNavigate: (url: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onStop: () => void;
  onHome: () => void;
  onSelectTab: (id: string) => void;
  onAddTab: () => void;
  onCloseTab: (id: string) => void;
}

const MiniFlagBox: React.FC<{ bg: string; spinning?: boolean }> = ({ bg, spinning }) => (
  <div
    className="w-7 h-7 border border-neutral-600 flex items-center justify-center shrink-0 shadow-inner"
    style={{ background: bg }}
  >
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      className={spinning ? 'animate-spin' : ''}
    >
      <path d="M3 5 Q8 3 11 5 L10 11 Q6 9 2 11 Z" fill="#F25022" />
      <path d="M13 5 Q17 7 21 5 L20 11 Q16 13 12 11 Z" fill="#7FBA00" />
      <path d="M2 13 Q6 11 10 13 L9 19 Q5 17 1 19 Z" fill="#00A4EF" />
      <path d="M12 13 Q16 15 20 13 L19 19 Q15 21 11 19 Z" fill="#FFB900" />
    </svg>
  </div>
);

export const BrowserChromeTop: React.FC<BrowserChromeProps> = (props) => {
  const {
    era,
    tabs,
    activeTab,
    currentUrl,
    addressDraft,
    setAddressDraft,
    loading,
    popupBannerOpen,
    onDismissPopupBanner,
    onTriggerRetroPopup,
    toolbarChaos,
    onToggleToolbarChaos,
    sidebarOpen,
    onToggleSidebar,
    darkMode,
    themeVariant,
    aeroGlassTint,
    aeroGlassAlpha,
    onNavigate,
    onBack,
    onForward,
    onReload,
    onStop,
    onHome,
    onSelectTab,
    onAddTab,
    onCloseTab,
  } = props;

  const canBack = activeTab.idx > 0;
  const canForward = activeTab.idx < activeTab.history.length - 1;
  const bookmarks = getEraBookmarks(era);

  const submitUrl = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate(addressDraft);
  };

  /* --------------------------------------------------------------------------
   * 1. WINDOWS 1.0 & 3.1: NETSCAPE NAVIGATOR 1.1 / NCSA MOSAIC (NO TABS!)
   * ------------------------------------------------------------------------ */
  if (era === '1.0' || era === '3.1') {
    return (
      <div className="bg-[#C0C0C0] text-black border-b-2 border-[#808080] select-none shrink-0">
        {/* Menu Bar */}
        <div className="px-2 py-0.5 flex items-center gap-3 text-[11px] border-b border-[#808080]">
          {['File', 'Edit', 'View', 'Go', 'Bookmarks', 'Options', 'Directory', 'Help'].map((m) => (
            <span key={m} className="hover:bg-[#000080] hover:text-white px-1 cursor-default">
              {m}
            </span>
          ))}
        </div>

        {/* Classic Beveled Toolbar + Netscape N Meteor Throbber */}
        <div className="px-2 py-1 flex items-center justify-between gap-2 border-b border-[#808080]">
          <div className="flex flex-wrap items-center gap-1">
            {[
              { label: 'Back', fn: onBack, dis: !canBack },
              { label: 'Forward', fn: onForward, dis: !canForward },
              { label: 'Home', fn: onHome, dis: false },
              { label: 'Reload', fn: onReload, dis: false },
              { label: 'Images', fn: onReload, dis: false },
              { label: 'Open', fn: () => onNavigate('http://home.netscape.com'), dis: false },
              { label: 'Print', fn: () => {}, dis: false },
              { label: 'Find', fn: () => {}, dis: false },
              { label: 'Stop', fn: onStop, dis: !loading },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                disabled={b.dis}
                onClick={b.fn}
                className="px-2 py-0.5 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] text-[10.5px] font-semibold cursor-pointer disabled:opacity-45"
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Netscape N Meteor-Shower Throbber */}
          <div
            className="w-8 h-8 bg-[#0A1438] border-2 border-[#808080] flex items-center justify-center relative overflow-hidden shrink-0"
            title="Netscape Navigator Throbber"
          >
            <span className="font-serif font-black text-lg text-white z-10">N</span>
            {loading && (
              <>
                <span className="absolute top-1 left-1 w-1 h-1 bg-white rounded-full animate-ping" />
                <span className="absolute bottom-1 right-1 w-1 h-1 bg-sky-300 rounded-full animate-bounce" />
              </>
            )}
          </div>
        </div>

        {/* Location Input */}
        <form onSubmit={submitUrl} className="px-2 py-1 flex items-center gap-2 border-b border-[#808080]">
          <span className="font-bold text-[11px]">Location:</span>
          <input
            value={addressDraft}
            onChange={(e) => setAddressDraft(e.target.value)}
            className="flex-1 px-1.5 py-0.5 bg-white border-2 border-[#808080] border-r-white border-b-white text-[11px] font-mono outline-none select-text"
          />
        </form>

        {/* Directory Shortcuts */}
        <div className="px-2 py-1 flex items-center gap-1.5 overflow-x-auto text-[10.5px]">
          <span className="font-semibold">Bookmarks:</span>
          {bookmarks.map((b) => (
            <button
              key={b.url}
              type="button"
              onClick={() => onNavigate(b.url)}
              className={`px-2 py-0.5 border cursor-pointer shrink-0 ${
                currentUrl.toLowerCase() === b.url.toLowerCase()
                  ? 'bg-[#000080] text-white border-black'
                  : 'bg-[#DFDFDF] border-[#808080] hover:bg-white'
              }`}
            >
              {b.title}
            </button>
          ))}
        </div>
      </div>
    );
  }

  /* --------------------------------------------------------------------------
   * 2. WINDOWS 95 / 98: INTERNET EXPLORER 4.0 / 5.0
   * ------------------------------------------------------------------------ */
  if (era === '95') {
    return (
      <div className="bg-[#D4D0C8] text-black border-b-2 border-[#808080] select-none shrink-0">
        {/* Row 1: Menu + Recessed Flag Box */}
        <div className="px-2 py-0.5 flex items-center justify-between border-b border-[#ACA899]">
          <div className="flex items-center gap-3 text-[11px]">
            {['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map((m) => (
              <span key={m} className="hover:bg-[#000080] hover:text-white px-1 cursor-default">
                {m}
              </span>
            ))}
          </div>
          <MiniFlagBox bg="#000000" spinning={loading} />
        </div>

        {/* Row 2: Classic 16-Color Standard Toolbar */}
        <div className="px-2 py-1 flex items-center gap-1 border-b border-[#ACA899] overflow-x-auto">
          {[
            { icon: '<-', label: 'Back', fn: onBack, dis: !canBack },
            { icon: '->', label: 'Forward', fn: onForward, dis: !canForward },
            { icon: 'X', label: 'Stop', fn: onStop, dis: !loading },
            { icon: '↻', label: 'Refresh', fn: onReload, dis: false },
            { icon: 'H', label: 'Home', fn: onHome, dis: false },
            { icon: '?', label: 'Search', fn: () => onNavigate('http://www.altavista.com'), dis: false },
            { icon: '*', label: 'Favorites', fn: () => onNavigate('http://www.geocities.com/SiliconValley/98'), dis: false },
            { icon: 'T', label: 'History', fn: () => onNavigate('http://www.yahoo.com'), dis: false },
            { icon: '@', label: 'Mail', fn: () => onNavigate('http://www.hotmail.com'), dis: false },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              disabled={b.dis}
              onClick={b.fn}
              className="px-2 py-0.5 flex flex-col items-center hover:border hover:border-white hover:border-r-[#808080] hover:border-b-[#808080] border border-transparent cursor-pointer disabled:opacity-40 shrink-0"
            >
              <span className="text-xs leading-none">{b.icon}</span>
              <span className="text-[10px] leading-tight mt-0.5">{b.label}</span>
            </button>
          ))}
        </div>

        {/* Row 3: Address Bar + Links */}
        <div className="px-2 py-1 flex items-center gap-2 border-b border-[#ACA899]">
          <span className="text-[11px] text-neutral-700">Address</span>
          <form onSubmit={submitUrl} className="flex-1 flex items-center gap-1">
            <div className="flex-1 flex items-center bg-white border-2 border-[#808080] border-r-white border-b-white px-1.5 py-0.5">
              <span className="text-sky-700 font-black mr-1.5 text-[11px]">e</span>
              <input
                value={addressDraft}
                onChange={(e) => setAddressDraft(e.target.value)}
                className="flex-1 text-[11px] outline-none select-text bg-transparent"
              />
            </div>
            <button
              type="submit"
              className="px-2.5 py-0.5 bg-[#D4D0C8] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] text-[11px] font-semibold cursor-pointer"
            >
              Go
            </button>
          </form>
        </div>

        <div className="px-2 py-0.5 flex items-center gap-1.5 overflow-x-auto text-[10.5px] bg-[#D4D0C8]">
          <span className="text-neutral-600 shrink-0">Links &gt;&gt;</span>
          {bookmarks.map((b) => (
            <button
              key={b.url}
              type="button"
              onClick={() => onNavigate(b.url)}
              className={`px-2 py-0.5 rounded-xs cursor-pointer shrink-0 ${
                currentUrl.toLowerCase() === b.url.toLowerCase()
                  ? 'bg-[#000080] text-white font-semibold'
                  : 'hover:bg-white/60'
              }`}
            >
              {b.title}
            </button>
          ))}
        </div>
      </div>
    );
  }

  /* --------------------------------------------------------------------------
   * 3. WINDOWS XP: INTERNET EXPLORER 6 (REACTIVE TO LUNA BLUE/OLIVE/SILVER)
   * ------------------------------------------------------------------------ */
  if (era === 'xp') {
    const lunaBarBg =
      themeVariant === 'Olive Green'
        ? '#E9EAD8'
        : themeVariant === 'Silver'
          ? '#E5E7EE'
          : '#ECE9D8';
    const lunaBorder =
      themeVariant === 'Olive Green'
        ? '#B7BC96'
        : themeVariant === 'Silver'
          ? '#AEB4C4'
          : '#ACA899';

    return (
      <div className="text-black select-none shrink-0" style={{ background: lunaBarBg }}>
        {/* Row 1: Menu + White XP Flag Throbber */}
        <div className="px-2 py-0.5 flex items-center justify-between border-b" style={{ borderColor: lunaBorder }}>
          <div className="flex items-center gap-3 text-[11px]">
            {['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map((m) => (
              <span key={m} className="hover:bg-[#316AC5] hover:text-white px-1 cursor-default">
                {m}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleToolbarChaos}
              className="px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 border border-amber-500 text-[10px] font-semibold text-amber-950 cursor-pointer"
              title="Toggle 2004 Browser Toolbar Chaos"
            >
              {toolbarChaos ? 'Clean Toolbars' : '+ Add Classic Toolbars'}
            </button>
            <MiniFlagBox bg="#FFFFFF" spinning={loading} />
          </div>
        </div>

        {/* Row 2: Glossy Green Circle Back Button + IE 6 Toolbar */}
        <div className="px-2 py-1 flex items-center gap-1.5 border-b overflow-x-auto" style={{ borderColor: lunaBorder }}>
          <button
            type="button"
            disabled={!canBack}
            onClick={onBack}
            className="flex items-center gap-1 pr-1.5 py-0.5 rounded hover:bg-white/60 cursor-pointer disabled:opacity-40 shrink-0"
          >
            <span className="w-6 h-6 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-700 border border-emerald-900 text-white flex items-center justify-center font-bold shadow">
              ←
            </span>
            <span className="text-[11px] font-medium">Back</span>
          </button>
          <button
            type="button"
            disabled={!canForward}
            onClick={onForward}
            className="w-6 h-6 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-700 border border-emerald-900 text-white flex items-center justify-center font-bold shadow cursor-pointer disabled:opacity-40 shrink-0"
            title="Forward"
          >
            →
          </button>
          <div className="w-px h-5 bg-neutral-400 mx-0.5" />
          {[
            { icon: 'X', label: 'Stop', fn: onStop, dis: !loading },
            { icon: 'R', label: 'Refresh', fn: onReload, dis: false },
            { icon: 'H', label: 'Home', fn: onHome, dis: false },
            { icon: '?', label: 'Search', fn: () => onNavigate('http://www.google.com'), dis: false },
            { icon: '*', label: 'Favorites', fn: () => onNavigate('http://www.myspace.com/tom'), dis: false },
            { icon: 'T', label: 'History', fn: () => onNavigate('http://en.wikipedia.org'), dis: false },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              disabled={b.dis}
              onClick={b.fn}
              className="px-1.5 py-0.5 rounded hover:bg-white/60 flex items-center gap-1 text-[11px] cursor-pointer disabled:opacity-40 shrink-0"
            >
              <span>{b.icon}</span>
              <span className="hidden sm:inline">{b.label}</span>
            </button>
          ))}
        </div>

        {/* Row 3: Address + Glossy Green Go Button */}
        <div className="px-2 py-1 flex items-center gap-2 border-b" style={{ borderColor: lunaBorder }}>
          <span className="text-[11px] text-neutral-600">Address</span>
          <form onSubmit={submitUrl} className="flex-1 flex items-center gap-1.5">
            <div className="flex-1 flex items-center bg-white border border-[#7F9DB9] px-2 py-0.5">
              <span className="text-[#0054E3] font-black mr-1.5">e</span>
              <input
                value={addressDraft}
                onChange={(e) => setAddressDraft(e.target.value)}
                className="flex-1 text-[11px] outline-none select-text"
              />
            </div>
            <button
              type="submit"
              className="px-2.5 py-0.5 rounded bg-gradient-to-b from-emerald-400 to-emerald-700 border border-emerald-900 text-white font-bold text-[11px] cursor-pointer shadow-sm"
            >
              → Go
            </button>
          </form>
        </div>

        {/* Links Bar */}
        <div className="px-2 py-0.5 flex items-center gap-1.5 border-b overflow-x-auto text-[10.5px]" style={{ borderColor: lunaBorder }}>
          <span className="text-neutral-600 shrink-0">Links</span>
          {bookmarks.map((b) => (
            <button
              key={b.url}
              type="button"
              onClick={() => onNavigate(b.url)}
              className={`px-2 py-0.5 rounded cursor-pointer shrink-0 ${
                currentUrl.toLowerCase() === b.url.toLowerCase()
                  ? 'bg-[#316AC5] text-white font-semibold'
                  : 'hover:bg-white/70'
              }`}
            >
              {b.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onNavigate('http://this-site-does-not-exist-2004.invalid')}
            className="px-2 py-0.5 rounded hover:bg-rose-100 text-rose-700 cursor-pointer shrink-0"
          >
            404 Test
          </button>
        </div>

        {/* Optional 2004 Toolbar Chaos Easter Egg! */}
        {toolbarChaos && (
          <div className="divide-y divide-neutral-400 border-b border-neutral-500 text-[10.5px]">
            <div className="px-2 py-1 bg-gradient-to-r from-purple-700 to-purple-500 text-white flex items-center gap-2">
              <span className="font-black text-yellow-300">Y! Companion</span>
              <input placeholder="Search Yahoo!..." className="px-1.5 py-0.2 bg-white text-black w-32 rounded-xs" />
              <span>Check Mail (99+)</span>
              <span>Weather 72°F</span>
            </div>
            <div className="px-2 py-1 bg-gradient-to-r from-amber-300 to-yellow-200 text-black flex items-center gap-2">
              <span className="font-bold text-orange-800">Smiley Central Bar</span>
              <span>:)</span>
              <span>:D</span>
              <span>B-)</span>
              <span>Free Cursors!</span>
              <span>Blinkies!</span>
            </div>
            <div className="px-2 py-1 bg-gradient-to-r from-sky-100 to-blue-200 text-slate-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-red-700">Ask Jeeves Search</span>
                <span>• Popup Killer: 42 Blocked • WeatherBug</span>
              </div>
              <button type="button" onClick={onToggleToolbarChaos} className="underline text-blue-800 font-bold cursor-pointer">
                Uninstall All
              </button>
            </div>
          </div>
        )}

        {/* Pale-Yellow ActiveX / Pop-Up Blocker Info Bar */}
        {popupBannerOpen && (
          <div
            onClick={onTriggerRetroPopup}
            className="px-2.5 py-1 bg-[#FFFFE1] border-b border-amber-400 flex items-center justify-between text-[11px] cursor-pointer hover:bg-[#FFF9C4]"
          >
            <span>
              [!] Pop-up blocked. To see this pop-up or additional options click here...
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismissPopupBanner();
              }}
              className="px-1.5 font-bold hover:text-red-700 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
      </div>
    );
  }

  /* --------------------------------------------------------------------------
   * 4. WINDOWS VISTA & 7: TRANSLUCENT AERO GLASS IE 7 / 8 / 9
   * ------------------------------------------------------------------------ */
  if (era === 'vista' || era === '7') {
    const r = parseInt(aeroGlassTint.slice(1, 3), 16) || 30;
    const g = parseInt(aeroGlassTint.slice(3, 5), 16) || 136;
    const b = parseInt(aeroGlassTint.slice(5, 7), 16) || 229;
    const glassBg = `rgba(${r}, ${g}, ${b}, ${Math.max(0.28, aeroGlassAlpha * 0.45)})`;

    return (
      <div
        className="select-none shrink-0 border-b border-sky-900/40"
        style={{
          background: glassBg,
          backdropFilter: 'blur(14px)',
          backgroundImage:
            'linear-gradient(135deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.22) 100%)',
        }}
      >
        {/* Overlapping Glossy Circular Back/Forward + Address Pill + Instant Search */}
        <div className="px-2.5 py-1.5 flex items-center gap-2">
          <div className="flex items-center -space-x-1 shrink-0">
            <button
              type="button"
              disabled={!canBack}
              onClick={onBack}
              className="w-8 h-8 rounded-full bg-gradient-to-b from-sky-300 via-blue-600 to-blue-900 border-2 border-white/85 text-white font-bold shadow-lg cursor-pointer disabled:opacity-45 z-10"
              title="Back"
            >
              ←
            </button>
            <button
              type="button"
              disabled={!canForward}
              onClick={onForward}
              className="w-6 h-6 rounded-full bg-gradient-to-b from-sky-300 via-blue-600 to-blue-900 border border-white/80 text-white text-xs font-bold shadow cursor-pointer disabled:opacity-45"
              title="Forward"
            >
              →
            </button>
          </div>

          <form onSubmit={submitUrl} className="flex-1 flex items-center bg-white/92 border border-sky-900/40 rounded-sm px-2 py-0.5 shadow-inner">
            <span className="text-emerald-600 mr-1.5" title="HTTPS Verified">SSL</span>
            <input
              value={addressDraft}
              onChange={(e) => setAddressDraft(e.target.value)}
              className="flex-1 text-[11px] text-black outline-none select-text bg-transparent"
            />
            <button type="button" onClick={onReload} className="px-1 text-sky-700 hover:text-black cursor-pointer" title="Refresh">
              ↻
            </button>
            <button type="button" onClick={onStop} className="px-1 text-rose-600 hover:text-black cursor-pointer" title="Stop">
              X
            </button>
          </form>

          {/* Separate Instant Search Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onNavigate('http://www.bing.com');
            }}
            className="hidden sm:flex items-center w-44 bg-white/90 border border-sky-900/40 rounded-sm px-2 py-0.5 shadow-inner"
          >
            <input
              placeholder="Live Search / Bing"
              className="flex-1 text-[11px] text-black outline-none bg-transparent"
            />
            <button type="submit" className="text-sky-700 font-bold cursor-pointer">Go</button>
          </form>
        </div>

        {/* Multi-Tab Strip + Aero Command Bar */}
        <div className="px-2.5 pb-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {tabs.map((t) => {
              const active = t.id === activeTab.id;
              const title = getSiteTitle(t.history[t.idx] ?? '');
              return (
                <div
                  key={t.id}
                  onClick={() => onSelectTab(t.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-t text-[11px] max-w-[165px] cursor-pointer border-b-2 ${
                    active
                      ? 'bg-white text-black font-semibold border-[#1E88E5] shadow'
                      : 'bg-white/45 text-slate-900 hover:bg-white/70 border-transparent'
                  }`}
                >
                  <span className="truncate">{title}</span>
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseTab(t.id);
                      }}
                      className="hover:text-red-600 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={onAddTab}
              className="px-2 py-1 rounded bg-white/50 hover:bg-white/80 text-black font-bold text-[11px] cursor-pointer"
              title="New Tab"
            >
              +
            </button>
          </div>

          <div className="hidden md:flex items-center gap-1 text-[10.5px] text-slate-900 font-medium shrink-0">
            <button type="button" onClick={onHome} className="px-1.5 py-0.5 rounded hover:bg-white/40 cursor-pointer">Home</button>
            <button
              type="button"
              onClick={() => onNavigate('http://www.twitter.com')}
              className="px-1.5 py-0.5 rounded bg-orange-500 text-white font-bold cursor-pointer"
              title="Subscribe to RSS Feed"
            >
              RSS
            </button>
            <button type="button" onClick={() => onNavigate('http://www.facebook.com')} className="px-1.5 py-0.5 rounded hover:bg-white/40 cursor-pointer">Favorites</button>
            <span className="px-1.5 py-0.5 rounded hover:bg-white/40 cursor-default">Page ▾</span>
            <span className="px-1.5 py-0.5 rounded hover:bg-white/40 cursor-default">Safety ▾</span>
            <span className="px-1.5 py-0.5 rounded hover:bg-white/40 cursor-default">Tools ▾</span>
          </div>
        </div>

        {/* Vista/7 Quick Bookmarks Strip */}
        <div className="px-2.5 py-0.5 bg-white/70 border-t border-white/60 flex items-center gap-1.5 overflow-x-auto text-[10.5px] text-slate-900">
          <span className="font-semibold opacity-70 shrink-0">Favorites:</span>
          {bookmarks.map((b) => (
            <button
              key={b.url}
              type="button"
              onClick={() => onNavigate(b.url)}
              className={`px-2 py-0.5 rounded cursor-pointer shrink-0 ${
                currentUrl.toLowerCase() === b.url.toLowerCase()
                  ? 'bg-[#1E88E5] text-white font-semibold'
                  : 'hover:bg-sky-200/60'
              }`}
            >
              {b.title}
            </button>
          ))}
        </div>
      </div>
    );
  }

  /* --------------------------------------------------------------------------
   * 5. WINDOWS 8: FLAT METRO IE 10 (ZERO BLUR, 0PX RADIUS)
   * ------------------------------------------------------------------------ */
  if (era === '8') {
    return (
      <div className="bg-white text-black border-b border-neutral-300 select-none shrink-0">
        {/* Flat Square Tabs */}
        <div className="flex items-center bg-[#F2F2F2] border-b border-neutral-300 px-2 pt-1 gap-1">
          {tabs.map((t) => {
            const active = t.id === activeTab.id;
            return (
              <div
                key={t.id}
                onClick={() => onSelectTab(t.id)}
                className={`px-3 py-1.5 text-[11px] flex items-center gap-2 max-w-[170px] cursor-pointer border-b-2 ${
                  active ? 'bg-white font-bold border-[#0078D7]' : 'bg-[#E5E5E5] border-transparent text-neutral-700'
                }`}
              >
                <span className="truncate">{getSiteTitle(t.history[t.idx] ?? '')}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(t.id);
                    }}
                    className="cursor-pointer font-bold"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
          <button type="button" onClick={onAddTab} className="px-2.5 py-1 bg-[#E5E5E5] hover:bg-white font-bold cursor-pointer">
            +
          </button>
        </div>

        {/* Circular Outlined Back/Forward + Flat Address */}
        <div className="px-3 py-2 flex items-center gap-2">
          <button
            type="button"
            disabled={!canBack}
            onClick={onBack}
            className="w-7 h-7 rounded-full border-2 border-[#0078D7] text-[#0078D7] flex items-center justify-center font-bold cursor-pointer disabled:opacity-35"
          >
            ←
          </button>
          <button
            type="button"
            disabled={!canForward}
            onClick={onForward}
            className="w-7 h-7 rounded-full border-2 border-[#0078D7] text-[#0078D7] flex items-center justify-center font-bold cursor-pointer disabled:opacity-35"
          >
            →
          </button>
          <form onSubmit={submitUrl} className="flex-1 flex items-center">
            <input
              value={addressDraft}
              onChange={(e) => setAddressDraft(e.target.value)}
              className="flex-1 px-2.5 py-1 border border-neutral-400 text-xs outline-none select-text"
            />
          </form>
          <button
            type="button"
            onClick={onHome}
            className="px-2.5 py-1 bg-[#0078D7] text-white text-[11px] font-semibold cursor-pointer"
          >
            Pin
          </button>
        </div>
      </div>
    );
  }

  /* --------------------------------------------------------------------------
   * 6. WINDOWS 10 & 11: MICROSOFT EDGE (LIGHT/DARK AWARE + MICA + SIDEBAR)
   * ------------------------------------------------------------------------ */
  const isWin11 = era === '11';
  const isDark = darkMode === 1;

  return (
    <div
      className={`select-none shrink-0 border-b ${
        isDark
          ? 'bg-[#20242D] text-slate-100 border-white/10'
          : 'bg-[#F3F5F8] text-slate-900 border-neutral-300'
      }`}
    >
      {/* Tab Strip */}
      <div
        className={`flex items-center gap-1 px-2 pt-1.5 ${
          isDark ? 'bg-[#14171D]' : isWin11 ? 'bg-[#E8ECF2]/90 backdrop-blur-md' : 'bg-[#DEE1E6]'
        }`}
      >
        {tabs.map((t) => {
          const active = t.id === activeTab.id;
          return (
            <div
              key={t.id}
              onClick={() => onSelectTab(t.id)}
              className={`flex items-center gap-2 px-3 py-1.5 max-w-[180px] text-[11px] cursor-pointer transition-colors ${
                isWin11 ? 'rounded-t-xl' : 'rounded-none'
              } ${
                active
                  ? isDark
                    ? 'bg-[#2B303B] text-white font-semibold'
                    : 'bg-white text-black font-semibold shadow-sm'
                  : isDark
                    ? 'text-slate-400 hover:bg-white/10'
                    : 'text-slate-600 hover:bg-white/50'
              }`}
            >
              <span className="truncate">{getSiteTitle(t.history[t.idx] ?? '')}</span>
              {tabs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(t.id);
                  }}
                  className="hover:text-rose-500 font-bold cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={onAddTab}
          className={`w-6 h-6 flex items-center justify-center font-bold cursor-pointer ${
            isWin11 ? 'rounded-full hover:bg-black/10' : 'hover:bg-black/10'
          }`}
          title="New tab"
        >
          +
        </button>
      </div>

      {/* Navigation & Address Row */}
      <div className={`px-2.5 py-1.5 flex items-center gap-1.5 ${isDark ? 'bg-[#2B303B]' : 'bg-white'}`}>
        <button
          type="button"
          disabled={!canBack}
          onClick={onBack}
          className={`px-2 py-1 cursor-pointer disabled:opacity-35 ${isWin11 ? 'rounded-full hover:bg-black/10' : 'hover:bg-black/10'}`}
        >
          ←
        </button>
        <button
          type="button"
          disabled={!canForward}
          onClick={onForward}
          className={`px-2 py-1 cursor-pointer disabled:opacity-35 ${isWin11 ? 'rounded-full hover:bg-black/10' : 'hover:bg-black/10'}`}
        >
          →
        </button>
        <button
          type="button"
          onClick={onReload}
          className={`px-2 py-1 cursor-pointer ${isWin11 ? 'rounded-full hover:bg-black/10' : 'hover:bg-black/10'}`}
          title="Refresh"
        >
          {loading ? 'X' : '↻'}
        </button>
        <button
          type="button"
          onClick={onHome}
          className={`px-2 py-1 cursor-pointer ${isWin11 ? 'rounded-full hover:bg-black/10' : 'hover:bg-black/10'}`}
          title="Home"
        >
          Home
        </button>

        <form onSubmit={submitUrl} className="flex-1 flex items-center">
          <div
            className={`flex-1 flex items-center px-3 py-1 border ${
              isWin11 ? 'rounded-full' : ''
            } ${isDark ? 'bg-[#1F242D] border-white/15' : 'bg-[#F3F5F8] border-neutral-300'}`}
          >
            <span className="text-emerald-500 mr-2 text-[11px]">SSL</span>
            <input
              value={addressDraft}
              onChange={(e) => setAddressDraft(e.target.value)}
              className="flex-1 text-xs outline-none bg-transparent select-text"
            />
          </div>
        </form>

        <button
          type="button"
          onClick={() => onNavigate('https://github.com/windows-evolution-sim')}
          className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
            isWin11 ? 'rounded-full hover:bg-black/10' : 'hover:bg-black/10'
          }`}
          title="Open-Source Repository"
        >
          GitHub
        </button>

        {isWin11 && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
              sidebarOpen
                ? 'bg-sky-600 text-white'
                : isDark
                  ? 'bg-white/10 hover:bg-white/20 text-sky-300'
                  : 'bg-sky-100 hover:bg-sky-200 text-sky-800'
            }`}
            title="Toggle Fluent Edge Sidebar & Copilot"
          >
            Sidebar
          </button>
        )}
      </div>

      {/* Favorites Strip */}
      <div
        className={`px-3 py-1 flex items-center gap-1.5 overflow-x-auto text-[11px] border-t ${
          isDark ? 'bg-[#222731] border-white/10 text-slate-300' : 'bg-[#F8FAFC] border-neutral-200 text-slate-700'
        }`}
      >
        <span className="opacity-65 shrink-0">Time Machine:</span>
        {bookmarks.map((b) => (
          <button
            key={b.url}
            type="button"
            onClick={() => onNavigate(b.url)}
            className={`px-2 py-0.5 cursor-pointer shrink-0 ${isWin11 ? 'rounded-full' : ''} ${
              currentUrl.toLowerCase() === b.url.toLowerCase()
                ? 'bg-[#0078D4] text-white font-semibold'
                : isDark
                  ? 'hover:bg-white/10'
                  : 'hover:bg-black/5'
            }`}
          >
            {b.title}
          </button>
        ))}
      </div>
    </div>
  );
};

export const BrowserChromeStatus: React.FC<{
  era: EraId;
  loading: boolean;
  loadingStage: string;
  scanReveal: number;
  zoom: number;
  setZoom: (z: number) => void;
}> = ({ era, loading, loadingStage, scanReveal, zoom, setZoom }) => {
  if (era === '1.0' || era === '3.1') {
    return (
      <div className="px-2 py-0.5 bg-[#C0C0C0] border-t-2 border-[#808080] flex items-center gap-2 text-[10.5px] text-black select-none shrink-0">
        {/* Golden Security Key SVG */}
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="5" cy="8" r="3" fill="#FACC15" stroke="#854D0E" strokeWidth="1" />
          <path d="M8 8 H15 V11 H13 V9.5 H11 V11 H8 Z" fill="#FACC15" stroke="#854D0E" strokeWidth="0.8" />
        </svg>
        <div className="w-28 h-2.5 bg-white border border-[#808080] overflow-hidden">
          <div className="h-full bg-[#000080] transition-all" style={{ width: `${scanReveal}%` }} />
        </div>
        <span>{loading ? loadingStage : 'Document: Done'}</span>
      </div>
    );
  }

  if (era === '95' || era === 'xp') {
    return (
      <div className="px-2.5 py-0.5 bg-[#ECE9D8] border-t border-[#ACA899] flex items-center justify-between text-[10.5px] text-neutral-700 select-none shrink-0">
        <div className="flex items-center gap-2">
          <span>[Doc]</span>
          <span>{loading ? loadingStage : 'Done'}</span>
          {loading && (
            <div className="w-24 h-2.5 bg-white border border-neutral-500 overflow-hidden">
              <div className="h-full bg-[#0054E3] transition-all" style={{ width: `${scanReveal}%` }} />
            </div>
          )}
        </div>
        <span>Internet</span>
      </div>
    );
  }

  if (era === 'vista' || era === '7') {
    return (
      <div className="px-2.5 py-0.5 bg-[#F1F5FB] border-t border-[#C4D3E8] flex items-center justify-between text-[10.5px] text-slate-700 select-none shrink-0">
        <span>{loading ? loadingStage : 'Done'}</span>
        <div className="flex items-center gap-3">
          <span>Internet | Protected Mode: On</span>
          <div className="flex items-center gap-1">
            {[75, 100, 125].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom(z)}
                className={`px-1.5 rounded cursor-pointer ${
                  zoom === z ? 'bg-[#1E88E5] text-white font-bold' : 'hover:bg-sky-100'
                }`}
              >
                {z}%
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
