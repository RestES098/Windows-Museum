/**
 * Phase 5E-2: Live Interactive Windows 8 / 8.1 Charms Bar
 * - All 5 Charms (`Search`, `Share`, `Start`, `Devices`, `Settings`) perform real actions
 *   inside authentic Metro dark right-side flyout panels!
 * - Zero Unicode emojis — crisp inline SVGs for Wi-Fi, Battery, and all 5 Charms.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { getLauncherEntries } from '../eras/shellActions';
import { openNode } from '../kernel/commands';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { buildEraShareUrl, copyTextSafely } from '../system/eraUrlSync';
import { useSystemSettings } from '../system/systemSettingsStore';
import { searchVfs } from '../system/vfsStore';

type CharmDrawer = 'search' | 'share' | 'devices' | 'settings' | null;

const PROJECT_MODES = [
  { id: 'pc', en: 'PC screen only', fa: 'فقط صفحه نمایش اصلی' },
  { id: 'dup', en: 'Duplicate', fa: 'تکرار تصویر' },
  { id: 'ext', en: 'Extend', fa: 'گسترش میز کار' },
  { id: 'sec', en: 'Second screen only', fa: 'فقط نمایشگر دوم' },
] as const;

export const Win8CharmsBar: React.FC = () => {
  const era = useSystem((s) => s.era);
  const toggleStart = useSystem((s) => s.toggleStart);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const lang = useRealismStore((s) => s.lang);
  const pushNotification = useRealismStore((s) => s.pushNotification);
  const { settings, update } = useSystemSettings();
  const wm = useWindowManager();

  const [open, setOpen] = useState(false);
  const [activeCharm, setActiveCharm] = useState<CharmDrawer>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [projectMode, setProjectMode] = useState<'pc' | 'dup' | 'ext' | 'sec'>('pc');
  const [shareCopied, setShareCopied] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const dwellRef = useRef<number | null>(null);

  const clearDwell = () => {
    if (dwellRef.current !== null) {
      window.clearTimeout(dwellRef.current);
      dwellRef.current = null;
    }
  };

  useEffect(() => {
    if (era !== '8') {
      clearDwell();
      setOpen(false);
      setActiveCharm(null);
      return;
    }
    setOpen(false);
    setActiveCharm(null);
    const onEdition = () => {
      clearDwell();
      setOpen(false);
      setActiveCharm(null);
    };
    const onToggle = () => {
      clearDwell();
      setOpen((prev) => {
        if (prev) setActiveCharm(null);
        return !prev;
      });
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        clearDwell();
        setOpen(false);
        setActiveCharm(null);
      }
    };
    window.addEventListener('wes:win8-edition', onEdition);
    window.addEventListener('wes:toggle-win8-charms', onToggle);
    window.addEventListener('keydown', onKey);
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearDwell();
      window.removeEventListener('wes:win8-edition', onEdition);
      window.removeEventListener('wes:toggle-win8-charms', onToggle);
      window.removeEventListener('keydown', onKey);
      window.clearInterval(id);
    };
  }, [era]);

  const searchResults = useMemo(() => {
    if (activeCharm !== 'search') return { apps: [], files: [] };
    const q = searchQuery.trim().toLowerCase();
    const apps = getLauncherEntries('8')
      .filter((a) => !q || a.label.toLowerCase().includes(q))
      .slice(0, 7);
    const files = q ? searchVfs(q).slice(0, 6) : [];
    return { apps, files };
  }, [activeCharm, searchQuery]);

  if (era !== '8') return null;

  const isFa = lang === 'fa';

  const closeAll = () => {
    setOpen(false);
    setActiveCharm(null);
  };

  const handleShareLink = async () => {
    const win8Ed = (() => {
      try {
        return sessionStorage.getItem('wes.win8Edition') === '8' ? '8' : '8.1';
      } catch {
        return '8.1';
      }
    })();
    const url = buildEraShareUrl('8', '98', win8Ed, lang);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'Windows Museum · Collector\'s Edition', text: `Windows ${win8Ed}`, url });
        return;
      } catch {
        /* fallback to clipboard */
      }
    }
    const ok = await copyTextSafely(url);
    if (ok) {
      setShareCopied(true);
      pushNotification(
        isFa ? 'اشتراک‌گذاری ویندوز ۸' : 'Windows 8 Share',
        isFa ? 'لینک مستقیم این نسل کپی شد.' : 'Direct era link copied to clipboard.',
      );
      window.setTimeout(() => setShareCopied(false), 2000);
    }
  };

  const handleCopySummary = async () => {
    const summary = `Windows Museum · Collector's Edition — Windows 8 (${wm.windows.length} open windows)`;
    await copyTextSafely(summary);
    window.dispatchEvent(
      new CustomEvent('wes:push-clipboard-text', {
        detail: { text: summary, sourceApp: 'Charms Share' },
      }),
    );
    pushNotification(
      isFa ? 'ذخیره در کلیپ‌بورد' : 'Copied to Clipboard History',
      summary,
    );
  };

  const charms = [
    {
      id: 'search' as const,
      label: isFa ? 'جستجو' : 'Search',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" strokeLinecap="round" />
        </svg>
      ),
      onClick: () => setActiveCharm((c) => (c === 'search' ? null : 'search')),
    },
    {
      id: 'share' as const,
      label: isFa ? 'اشتراک' : 'Share',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="17" cy="6" r="2.5" />
          <circle cx="7" cy="12" r="2.5" />
          <circle cx="17" cy="18" r="2.5" />
          <path d="M9.3 10.8l5.4-3.6M9.3 13.2l5.4 3.6" />
        </svg>
      ),
      onClick: () => setActiveCharm((c) => (c === 'share' ? null : 'share')),
    },
    {
      id: 'start' as const,
      label: isFa ? 'استارت' : 'Start',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <polygon points="3,6 11,4.8 11,11.4 3,11.4" />
          <polygon points="12.5,4.6 21,3.3 21,11.4 12.5,11.4" />
          <polygon points="3,12.6 11,12.6 11,19.2 3,18" />
          <polygon points="12.5,12.6 21,12.6 21,20.7 12.5,19.4" />
        </svg>
      ),
      onClick: () => {
        closeAll();
        toggleStart();
      },
    },
    {
      id: 'devices' as const,
      label: isFa ? 'دستگاه‌ها' : 'Devices',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="5" width="14" height="10" />
          <path d="M8 18h4M19 9h2v9h-4v-3" />
        </svg>
      ),
      onClick: () => setActiveCharm((c) => (c === 'devices' ? null : 'devices')),
    },
    {
      id: 'settings' as const,
      label: isFa ? 'تنظیمات' : 'Settings',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" strokeLinecap="round" />
        </svg>
      ),
      onClick: () => setActiveCharm((c) => (c === 'settings' ? null : 'settings')),
    },
  ];

  const wifiOnline = settings.wifiEnabled && !settings.airplaneMode;

  const startHotCornerDwell = () => {
    clearDwell();
    dwellRef.current = window.setTimeout(() => {
      dwellRef.current = null;
      setOpen(true);
    }, 180);
  };

  return (
    <>
      <div
        data-testid="win8-hotcorner-top"
        onMouseEnter={startHotCornerDwell}
        onMouseLeave={clearDwell}
        className="fixed top-24 right-0 w-3 h-10"
        style={{ zIndex: Z_LAYERS.dock - 1 }}
      />
      <div
        data-testid="win8-hotcorner-bottom"
        onMouseEnter={startHotCornerDwell}
        onMouseLeave={clearDwell}
        className="fixed bottom-10 right-0 w-3 h-10"
        style={{ zIndex: Z_LAYERS.dock - 1 }}
      />

      {!open && (
        <button
          type="button"
          data-testid="win8-charms-tab"
          onClick={() => setOpen(true)}
          title={isFa ? 'نوار Charms' : 'Charms Bar'}
          className="fixed right-0 top-1/2 -translate-y-1/2 px-1 py-3 bg-black/75 hover:bg-[#0078D7] text-white text-[10px] border border-r-0 border-white/25 cursor-pointer"
          style={{ zIndex: Z_LAYERS.dock - 1 }}
        >
          ‹
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0"
          style={{ zIndex: Z_LAYERS.flyout + 2 }}
          onPointerDown={closeAll}
        >
          {/* Active Charm Flyout Drawer */}
          {activeCharm && (
            <div
              data-testid={`win8-charm-drawer-${activeCharm}`}
              dir={isFa ? 'rtl' : 'ltr'}
              onPointerDown={(e) => e.stopPropagation()}
              className="fixed top-0 bottom-0 right-[92px] w-[310px] max-w-[78vw] bg-[#180052]/95 border-l border-white/20 text-white p-5 flex flex-col gap-4 shadow-2xl overflow-y-auto backdrop-blur-md select-none text-xs"
            >
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <h3 className="text-xl font-light tracking-tight capitalize">
                  {activeCharm === 'search'
                    ? isFa ? 'جستجو' : 'Search'
                    : activeCharm === 'share'
                      ? isFa ? 'اشتراک‌گذاری' : 'Share'
                      : activeCharm === 'devices'
                        ? isFa ? 'دستگاه‌ها' : 'Devices'
                        : isFa ? 'تنظیمات' : 'Settings'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveCharm(null)}
                  className="w-7 h-7 bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer font-bold"
                >
                  x
                </button>
              </div>

              {activeCharm === 'search' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isFa ? 'جستجوی برنامه‌ها و فایل‌ها...' : 'Search apps and VFS files...'}
                    className="w-full px-3 py-2 bg-white text-black outline-none border-2 border-[#0078D7] select-text"
                  />
                  <div className="space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-sky-300 font-bold">
                      {isFa ? 'برنامه‌ها' : 'Apps'}
                    </div>
                    {searchResults.apps.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          closeAll();
                          entry.onLaunch();
                        }}
                        className="w-full text-start px-3 py-2 bg-white/10 hover:bg-[#0078D7] cursor-pointer truncate"
                      >
                        {entry.label}
                      </button>
                    ))}
                  </div>
                  {searchResults.files.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">
                        {isFa ? 'فایل‌های VFS' : 'Files'}
                      </div>
                      {searchResults.files.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            closeAll();
                            openNode(f);
                          }}
                          className="w-full text-start px-3 py-1.5 bg-white/10 hover:bg-[#0078D7] cursor-pointer truncate"
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeCharm === 'share' && (
                <div className="space-y-3">
                  <div className="p-3 bg-white/10 border border-white/15 space-y-1">
                    <div className="font-bold text-sky-300">Windows Museum · Collector's Edition</div>
                    <div className="text-white/80">
                      {isFa
                        ? `ویندوز ۸ با ${wm.windows.length} پنجره باز آماده اشتراک است.`
                        : `Windows 8 workspace (${wm.windows.length} open windows).`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleShareLink()}
                    className="w-full py-2.5 bg-[#0078D7] hover:bg-[#1E88E5] font-bold cursor-pointer"
                  >
                    {shareCopied
                      ? isFa ? 'لینک کپی شد' : 'Era Link Copied'
                      : isFa ? 'کپی / اشتراک لینک مستقیم' : 'Copy / Share Era Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopySummary()}
                    className="w-full py-2.5 bg-white/15 hover:bg-white/25 font-semibold cursor-pointer"
                  >
                    {isFa ? 'کپی خلاصه به کلیپ‌بورد' : 'Copy Summary to Clipboard'}
                  </button>
                </div>
              )}

              {activeCharm === 'devices' && (
                <div className="space-y-3">
                  <div className="text-[10px] uppercase tracking-wider text-sky-300 font-bold">
                    {isFa ? 'انتخاب حالت نمایشگر دوم (Project)' : 'Project Second Screen'}
                  </div>
                  <div className="space-y-1.5">
                    {PROJECT_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setProjectMode(m.id);
                          pushNotification(
                            isFa ? 'خروجی تصویر' : 'Project Mode',
                            isFa ? m.fa : m.en,
                          );
                        }}
                        className={`w-full text-start px-3 py-2.5 border cursor-pointer font-semibold ${
                          projectMode === m.id
                            ? 'bg-[#0078D7] border-white text-white'
                            : 'bg-white/10 border-white/15 hover:bg-white/20'
                        }`}
                      >
                        {isFa ? m.fa : m.en}
                      </button>
                    ))}
                  </div>
                  <div className="p-3 bg-white/10 border border-white/15 space-y-1">
                    <div className="text-[10px] text-emerald-300 font-bold">
                      {isFa ? 'خروجی صدا' : 'Audio Output'}
                    </div>
                    <div>Web Audio Synthesizer (Master {settings.volMaster}%)</div>
                  </div>
                </div>
              )}

              {activeCharm === 'settings' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>{isFa ? 'روشنایی صفحه' : 'Brightness'}</span>
                      <span>{settings.brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={115}
                      value={settings.brightness}
                      onChange={(e) => update({ brightness: Number(e.target.value) })}
                      className="w-full accent-[#0078D7]"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>{isFa ? 'صدای اصلی' : 'Volume'}</span>
                      <span>{settings.volMaster}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={settings.volMaster}
                      onChange={(e) => update({ volMaster: Number(e.target.value) })}
                      className="w-full accent-[#0078D7]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => update({ wifiEnabled: !settings.wifiEnabled })}
                      className={`p-2.5 border text-start cursor-pointer font-semibold ${
                        wifiOnline ? 'bg-[#0078D7] border-white' : 'bg-white/10 border-white/20'
                      }`}
                    >
                      {isFa ? (wifiOnline ? 'وای‌فای: روشن' : 'وای‌فای: خاموش') : wifiOnline ? 'Wi-Fi: ON' : 'Wi-Fi: OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => update({ doNotDisturb: !settings.doNotDisturb })}
                      className={`p-2.5 border text-start cursor-pointer font-semibold ${
                        settings.doNotDisturb ? 'bg-amber-600 border-white' : 'bg-white/10 border-white/20'
                      }`}
                    >
                      {isFa ? (settings.doNotDisturb ? 'اعلان: بی‌صدا' : 'اعلان: روشن') : settings.doNotDisturb ? 'Alerts: Quiet' : 'Alerts: ON'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      closeAll();
                      setShutDownOpen(true);
                    }}
                    className="w-full py-2 bg-rose-700 hover:bg-rose-600 font-bold cursor-pointer"
                  >
                    {isFa ? 'خاموش کردن / خواب' : 'Power (Shut down / Sleep)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeAll();
                      wm.open('controlpanel', { initialSection: 'pc-settings' }, { w: 860, h: 580 });
                    }}
                    className="w-full py-2.5 bg-white/15 hover:bg-white/25 border border-white/30 font-bold cursor-pointer"
                  >
                    {isFa ? 'تغییر تنظیمات رایانه (PC Settings)' : 'Change PC settings'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Pitch-Black Right Vertical Charms Bar */}
          <aside
            data-testid="win8-charms-bar"
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed top-0 right-0 bottom-0 w-[92px] bg-black text-white border-l border-white/15 flex flex-col justify-center gap-2 px-2 select-none shadow-2xl"
          >
            {charms.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={c.onClick}
                className={`flex flex-col items-center gap-1.5 py-3 px-1 transition-colors cursor-pointer text-white ${
                  activeCharm === c.id ? 'bg-[#0078D7]' : 'hover:bg-[#0078D7]/80'
                }`}
              >
                {c.icon}
                <span className="text-[11px] font-light tracking-wide">{c.label}</span>
              </button>
            ))}
          </aside>

          {/* Bottom-Left Oversized Translucent Black Metro Clock/Network Card (Zero Emojis) */}
          <div
            data-testid="win8-charms-clock"
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed bottom-12 left-8 px-6 py-4 bg-black/88 text-white border border-white/20 flex items-center gap-6 select-none shadow-2xl"
          >
            <div className="flex flex-col items-center gap-2 text-[11px] opacity-90 border-r border-white/20 pr-5">
              <div className="flex items-center gap-1.5">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={wifiOnline ? '#38BDF8' : '#94A3B8'} strokeWidth="1.6" aria-hidden="true">
                  <path d="M2 6a9 9 0 0 1 12 0M4.5 9a5.5 5.5 0 0 1 7 0" strokeLinecap="round" />
                  <circle cx="8" cy="12" r="1.2" fill={wifiOnline ? '#38BDF8' : '#94A3B8'} />
                </svg>
                <span>{wifiOnline ? 'Wi-Fi' : 'Off'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#4ADE80" strokeWidth="1.5" aria-hidden="true">
                  <rect x="1.5" y="4.5" width="11" height="7" rx="1" />
                  <rect x="3" y="6" width="8" height="4" fill="#4ADE80" />
                  <line x1="14" y1="6.5" x2="14" y2="9.5" />
                </svg>
                <span>100%</span>
              </div>
            </div>
            <div>
              <div className="text-4xl font-extralight tracking-tight tabular-nums leading-none">
                {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="text-sm font-light text-white/85 mt-1">
                {now.toLocaleDateString(isFa ? 'fa-IR' : undefined, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
