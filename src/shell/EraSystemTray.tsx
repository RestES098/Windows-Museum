import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { VolumeSpeakerGlyph, useClockDisplay } from '../eras/shellActions';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import {
  toggleNotificationDrawer,
  useNotificationHistory,
} from '../system/NotificationCenterDrawer';
import { SystemTraySecurityIcon, SystemTrayStatusBadges } from '../system/SystemTraySecurityIcon';
import {
  TaskbarCalendarFlyout,
  TaskbarNetworkFlyout,
  TaskbarPowerFlyout,
  TaskbarVolumeFlyout,
  Win11QuickSettingsFlyout,
} from '../system/TaskbarInteractiveFlyouts';
import { openDialUpNetworking, useDialUpSession } from '../apps/DialUpNetworkingApp';
import { useSystemSettings } from '../system/systemSettingsStore';
import { useViewport } from '../system/viewportEngine';

type TrayPanel = 'clock' | 'network' | 'volume' | 'power' | 'usb' | 'quick' | null;

interface EraSystemTrayProps {
  era: EraId;
  onToggleWin8Charms?: () => void;
  onToggleWin10ActionCenter?: () => void;
  win10NotifCount?: number;
}

export const EraSystemTray: React.FC<EraSystemTrayProps> = ({
  era,
  onToggleWin8Charms,
  onToggleWin10ActionCenter,
  win10NotifCount = 0,
}) => {
  void onToggleWin10ActionCenter;
  const minimizeAll = useWindowManager((s) => s.minimizeAll);
  const setAeroPeek = useSystem((s) => s.setAeroPeek);
  const setStartOpen = useSystem((s) => s.setStartOpen);

  const lang = useRealismStore((s) => s.lang);
  const setLang = useRealismStore((s) => s.setLang);
  const isFa = lang === 'fa';
  const usbInserted = useRealismStore((s) => s.usbInserted);
  const setUsbInserted = useRealismStore((s) => s.setUsbInserted);
  const setPersonalizeOpen = useRealismStore((s) => s.setPersonalizeOpen);

  const [volume, setVolume] = useSimSetting<number>('SoundVolume', 70);
  const [muted, setMuted] = useSimSetting<number>('Muted', 0);
  const [brightness, setBrightness] = useSimSetting<number>('ScreenBrightness', 100);
  const [nightLight, setNightLight] = useSimSetting<number>('NightLight', 0);
  const [airplane, setAirplane] = useSimSetting<number>('AirplaneMode', 0);
  const [darkModeReg, setDarkModeReg] = useSimSetting<number>('DarkMode', 0);
  const [xpVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');
  const [win10Variant, setWin10Variant] = useEraSetting('10', 'ThemeVariant', 'Dark');
  const [win11Variant] = useEraSetting('11', 'ThemeVariant', 'Light');

  const { timeText, dateText } = useClockDisplay();
  const { settings: sysSettings } = useSystemSettings();
  const { unreadCount } = useNotificationHistory();
  const dialUp = useDialUpSession();
  const { isCompactViewport } = useViewport();
  const [compactTrayOpen, setCompactTrayOpen] = useState(false);
  const [xpTrayExpanded, setXpTrayExpanded] = useState(true);
  const [liveNow, setLiveNow] = useState(() => new Date());

  useEffect(() => {
    const ms = sysSettings.clockShowSeconds ? 1000 : 15000;
    const id = window.setInterval(() => setLiveNow(new Date()), ms);
    return () => window.clearInterval(id);
  }, [sysSettings.clockShowSeconds]);

  const effectiveTimeText = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        ...(sysSettings.clockShowSeconds ? { second: '2-digit' } : {}),
        hour12: !sysSettings.clock24h,
      }).format(liveNow);
    } catch {
      return timeText;
    }
  }, [liveNow, sysSettings.clock24h, sysSettings.clockShowSeconds, isFa, timeText]);

  const effectiveDateText = useMemo(() => {
    if (sysSettings.calendarType === 'jalali') {
      try {
        return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(liveNow);
      } catch {
        return dateText;
      }
    }
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'numeric',
        day: 'numeric',
        year: 'numeric',
      }).format(liveNow);
    } catch {
      return dateText;
    }
  }, [liveNow, sysSettings.calendarType, dateText]);

  const fullDateTooltip = useMemo(() => {
    try {
      const gregorian = liveNow.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      if (isFa || sysSettings.calendarType === 'jalali') {
        const jalali = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }).format(liveNow);
        return `${jalali} (${gregorian})`;
      }
      return gregorian;
    } catch {
      return effectiveDateText;
    }
  }, [liveNow, isFa, sysSettings.calendarType, effectiveDateText]);

  const [activePanel, setActivePanel] = useState<TrayPanel>(null);
  const [usbBalloon, setUsbBalloon] = useState<{ title: string; body: string } | null>(null);
  const [wifiOn, setWifiOn] = useState(true);
  const [btOn, setBtOn] = useState(true);
  const peekTimerRef = useRef<number | null>(null);
  const savedMinRef = useRef<string[]>([]);

  useEffect(() => {
    setActivePanel(null);
  }, [era]);

  useEffect(() => {
    const onOpenQs = () => {
      setStartOpen(false);
      toggleNotificationDrawer(false);
      setActivePanel('quick');
    };
    window.addEventListener('wes:open-quick-settings', onOpenQs);
    return () => window.removeEventListener('wes:open-quick-settings', onOpenQs);
  }, [setStartOpen]);

  useEffect(() => {
    if (!usbBalloon) return;
    const id = window.setTimeout(() => setUsbBalloon(null), 5000);
    return () => window.clearTimeout(id);
  }, [usbBalloon]);

  useEffect(() => {
    if (!activePanel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePanel(null);
    };
    const onOutsideDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element)) return;
      if (
        e.target.closest('[data-tray-root="true"]') ||
        e.target.closest('[data-tray-flyout="true"]')
      ) {
        return;
      }
      setActivePanel(null);
    };
    window.addEventListener('pointerdown', onOutsideDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onOutsideDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [activePanel]);

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';
  const isSilverXP = isXP && xpVariant === 'Silver';
  const isOliveXP = isXP && xpVariant === 'Olive Green';
  const isDarkTheme =
    era === '10' ? win10Variant !== 'Light' : era === '11' ? win11Variant === 'Dark' : darkModeReg === 1;

  const bottomOffset = Math.max(34, ERA_CONFIG[era].taskbar.height + 6);

  const togglePanel = (panel: TrayPanel) => {
    setStartOpen(false);
    toggleNotificationDrawer(false);
    setActivePanel((cur) => (cur === panel ? null : panel));
  };

  const handleVolumeRelease = () => {
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playVolumeDing(era);
    } catch {
      /* audio unavailable */
    }
  };

  const handleEjectUsb = () => {
    try {
      soundEngine.unlock();
      soundEngine.playUsbRemove();
      soundEngine.playBalloonPop();
    } catch {
      /* audio unavailable */
    }
    setUsbInserted(false);
    setActivePanel(null);
    setUsbBalloon({
      title: isFa ? 'جداسازی امن سخت‌افزار' : 'Safe To Remove Hardware',
      body: isFa
        ? 'اکنون می‌توانید فلش مموری (USB Drive E:) را با خیال راحت از سیستم جدا کنید.'
        : "The 'USB Mass Storage Device (E:)' can now be safely removed from the system.",
    });
  };

  const handleInsertUsb = () => {
    try {
      soundEngine.unlock();
      soundEngine.playUsbInsert();
    } catch {
      /* audio unavailable */
    }
    setUsbInserted(true);
    setActivePanel(null);
    setUsbBalloon({
      title: isFa ? 'فلش مموری متصل شد' : 'USB Mass Storage Detected',
      body: isFa
        ? 'درایو Kingston DataTraveler (E:) آماده استفاده در My Computer است.'
        : 'Kingston DataTraveler (E:) is ready in My Computer.',
    });
  };

  const flyoutChrome = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[3px_3px_0_rgba(0,0,0,0.4)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-md shadow-xl'
      : isAero
        ? 'bg-slate-900/84 text-white border border-white/60 rounded-lg shadow-[0_14px_36px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl'
        : isWin11
          ? 'bg-slate-900/90 text-slate-100 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-2xl'
          : 'bg-neutral-900/95 text-white border border-white/20 shadow-2xl';

  const trayWrapperStyle: React.CSSProperties =
    era === '95'
      ? {
          borderTop: '1px solid #808080',
          borderLeft: '1px solid #808080',
          borderRight: '1px solid #FFFFFF',
          borderBottom: '1px solid #FFFFFF',
        }
      : isXP
        ? {
            background: isOliveXP
              ? 'linear-gradient(180deg, #A3B878 0%, #83995D 100%)'
              : isSilverXP
                ? 'linear-gradient(180deg, #E2E3EC 0%, #B7B8C4 100%)'
                : 'linear-gradient(180deg, #169BF0 0%, #0E7CD6 100%)',
            color: isSilverXP ? '#111827' : '#FFFFFF',
          }
        : {};

  const portalFlyout = (node: React.ReactNode) =>
    typeof document !== 'undefined'
      ? createPortal(
          <div data-tray-flyout="true" onPointerDown={(e) => e.stopPropagation()}>
            {node}
          </div>,
          document.body,
        )
      : node;

  return (
    <>
      {/* Safely Remove Hardware Yellow Balloon (portaled outside taskbar backdrop-filter) */}
      {usbBalloon && portalFlyout(
        <div
          data-testid="usb-balloon-toast"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed right-3 w-72 p-3 rounded-lg bg-[#FFFFE1] text-black border border-black/65 shadow-2xl text-[11px] select-none"
          style={{ bottom: bottomOffset + 6, zIndex: Z_LAYERS.flyout + 25 }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="font-bold flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#047857" strokeWidth="2" aria-hidden="true">
                <path d="M8 2l5 6H3l5-6zM3 12h10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{usbBalloon.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setUsbBalloon(null)}
              className="w-4 h-4 rounded-sm border border-black/30 hover:bg-amber-200 flex items-center justify-center cursor-pointer"
            >
              ×
            </button>
          </div>
          <div className="mt-1 text-neutral-800 leading-snug">{usbBalloon.body}</div>
        </div>
      )}

      {/* Phase 5A-F2 & 5B-4: Portaled Interactive Taskbar Flyouts (immune to backdrop-filter clipping!) */}
      {activePanel === 'clock' && portalFlyout(
        <TaskbarCalendarFlyout era={era} onClose={() => setActivePanel(null)} />
      )}
      {activePanel === 'network' && portalFlyout(
        <TaskbarNetworkFlyout era={era} onClose={() => setActivePanel(null)} />
      )}
      {activePanel === 'volume' && portalFlyout(
        <TaskbarVolumeFlyout era={era} onClose={() => setActivePanel(null)} />
      )}
      {activePanel === 'power' && portalFlyout(
        <TaskbarPowerFlyout era={era} onClose={() => setActivePanel(null)} />
      )}

      {/* Phase 5A-F2 handles activePanel === 'volume' via TaskbarVolumeFlyout above */}

      {/* Safely Remove Hardware Popup */}
      {activePanel === 'usb' && portalFlyout(
        <div
          data-testid="usb-eject-flyout"
          dir={isFa ? 'rtl' : 'ltr'}
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed right-4 w-72 p-2.5 text-xs select-none ${flyoutChrome}`}
          style={{ bottom: bottomOffset, zIndex: Z_LAYERS.flyout + 22 }}
        >
          <div className="font-semibold pb-1.5 mb-1.5 border-b border-current/15 flex items-center justify-between">
            <span>{isFa ? 'مدیریت فلش مموری (USB)' : 'Safely Remove Hardware'}</span>
            <span className="text-[10px] opacity-70">(E:)</span>
          </div>
          {usbInserted ? (
            <button
              type="button"
              onClick={handleEjectUsb}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded bg-emerald-600/15 hover:bg-emerald-600/30 border border-emerald-500/40 text-start cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M8 2l5 6H3l5-6zM3 12h10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>
                {isFa
                  ? 'جداسازی امن Kingston DataTraveler (E:)'
                  : 'Safely remove Kingston DataTraveler (E:)'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleInsertUsb}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded bg-sky-600/20 hover:bg-sky-600/35 border border-sky-400/40 text-start cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M6 2v4M10 2v4M4 6h8v3a4 4 0 0 1-8 0V6zM8 13v2" strokeLinecap="round" />
              </svg>
              <span>
                {isFa
                  ? 'اتصال مجدد فلش مموری مجازی (E:)'
                  : 'Re-insert Virtual USB Drive (E:)'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Windows 11 Unified Fluent 2 Quick Settings OR Win 10 Quick Flyout */}
      {activePanel === 'quick' && portalFlyout(
        isWin11 ? (
          <Win11QuickSettingsFlyout onClose={() => setActivePanel(null)} />
        ) : (
        <div
          data-testid="win11-quick-settings"
          dir={isFa ? 'rtl' : 'ltr'}
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed right-3 w-80 p-4 text-xs flex flex-col gap-4 select-none ${flyoutChrome}`}
          style={{ bottom: bottomOffset, zIndex: Z_LAYERS.flyout + 22 }}
        >
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: isFa ? 'وای‌فای' : 'Wi-Fi', active: wifiOn && !airplane, onClick: () => setWifiOn((v) => !v) },
              { label: isFa ? 'بلوتوث' : 'Bluetooth', active: btOn && !airplane, onClick: () => setBtOn((v) => !v) },
              { label: isFa ? 'حالت پرواز' : 'Airplane', active: airplane === 1, onClick: () => setAirplane(airplane ? 0 : 1) },
              { label: isFa ? 'نور شب' : 'Night light', active: nightLight === 1, onClick: () => setNightLight(nightLight ? 0 : 1) },
              {
                label: isDarkTheme ? (isFa ? 'حالت تیره' : 'Dark mode') : isFa ? 'حالت روشن' : 'Light mode',
                active: isDarkTheme,
                onClick: () => {
                  const nextDark = !isDarkTheme;
                  setDarkModeReg(nextDark ? 1 : 0);
                  if (era === '10') setWin10Variant(nextDark ? 'Dark' : 'Light');
                },
              },
              {
                label: isFa ? 'شخصی‌سازی' : 'Personalize',
                active: false,
                onClick: () => {
                  setActivePanel(null);
                  setPersonalizeOpen(true);
                },
              },
            ].map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={pill.onClick}
                className="h-14 rounded-lg px-2 flex flex-col items-center justify-center gap-1 border cursor-pointer transition-colors"
                style={{
                  background: pill.active ? 'var(--accent, #0078D4)' : 'rgba(128,128,128,0.16)',
                  color: pill.active ? '#FFFFFF' : 'inherit',
                  borderColor: 'rgba(255,255,255,0.16)',
                }}
              >
                <span className="text-[11px] font-medium text-center leading-tight">{pill.label}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-3">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FACC15" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="4" fill="#FACC15" />
                <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3" strokeLinecap="round" />
              </svg>
              <input
                type="range"
                data-testid="win11-brightness-slider"
                min={35}
                max={100}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="flex-1 cursor-pointer accent-[#0078D4]"
              />
              <span className="w-8 text-end opacity-80">{brightness}%</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMuted(muted ? 0 : 1)}
                className="w-5 flex justify-center cursor-pointer"
              >
                <VolumeSpeakerGlyph muted={muted === 1} volume={volume} size={15} />
              </button>
              <input
                type="range"
                data-testid="win11-volume-slider"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => {
                  setVolume(Number(e.target.value));
                  if (muted) setMuted(0);
                }}
                onPointerUp={handleVolumeRelease}
                onKeyUp={handleVolumeRelease}
                className="flex-1 cursor-pointer accent-[#0078D4]"
              />
              <span className="w-8 text-end opacity-80">{muted ? '0%' : `${volume}%`}</span>
            </div>
          </div>
        </div>
        )
      )}

      {/* System Tray Strip inside Taskbar */}
      <div
        data-tray-root="true"
        onPointerDown={(e) => e.stopPropagation()}
        className={
          era === '95'
            ? 'h-[22px] px-1.5 flex items-center gap-1.5 shrink-0 ml-1'
            : isXP
              ? 'h-full px-2.5 flex items-center gap-2 border-l border-white/30 shrink-0'
              : era === '1.0' || era === '3.1'
                ? 'flex items-center gap-1.5 shrink-0'
                : 'h-full flex items-center gap-2 pl-2 border-l border-white/15 shrink-0'
        }
        style={trayWrapperStyle}
      >
        {/* Phase 5M: Compact Phone Quick Tray Toggle (prevents taskbar icon crushing on < 768px) */}
        {isCompactViewport && (
          <button
            type="button"
            data-tray-button="true"
            data-testid="compact-quick-tray-toggle"
            title={isFa ? 'آیکون‌های سینی' : 'Quick Tray'}
            onClick={(e) => {
              e.stopPropagation();
              setCompactTrayOpen((v) => !v);
            }}
            className="px-1.5 py-1 rounded hover:bg-white/20 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d={compactTrayOpen ? 'M2.5 4.2L6 7.8l3.5-3.6' : 'M2.5 7.8L6 4.2l3.5 3.6'} />
            </svg>
          </button>
        )}
        {isCompactViewport && compactTrayOpen && portalFlyout(
          <div
            data-testid="compact-quick-tray-sheet"
            dir={isFa ? 'rtl' : 'ltr'}
            className={`fixed right-2 p-2.5 flex flex-wrap items-center gap-2 max-w-[92vw] ${flyoutChrome}`}
            style={{ bottom: bottomOffset, zIndex: Z_LAYERS.flyout + 21 }}
          >
            <button type="button" onClick={() => setLang(isFa ? 'en' : 'fa')} className="px-2.5 py-1.5 rounded bg-current/10 text-xs font-bold cursor-pointer">
              {isFa ? 'FA' : 'EN'}
            </button>
            {!isClassic && (
              <button type="button" onClick={() => { setCompactTrayOpen(false); togglePanel('network'); }} className="px-2.5 py-1.5 rounded bg-current/10 text-xs font-medium cursor-pointer">
                {isFa ? 'شبکه' : 'Wi-Fi'}
              </button>
            )}
            <button type="button" onClick={() => { setCompactTrayOpen(false); togglePanel('volume'); }} className="px-2.5 py-1.5 rounded bg-current/10 text-xs font-medium cursor-pointer">
              {isFa ? 'صدا' : 'Volume'}
            </button>
            <button type="button" onClick={() => { setCompactTrayOpen(false); togglePanel('power'); }} className="px-2.5 py-1.5 rounded bg-current/10 text-xs font-medium cursor-pointer">
              {isFa ? 'باتری' : 'Power'}
            </button>
            {(era === '10' || era === '11') && (
              <button type="button" onClick={() => { setCompactTrayOpen(false); toggleNotificationDrawer(); }} className="px-2.5 py-1.5 rounded bg-sky-500/25 text-xs font-semibold cursor-pointer">
                {isFa ? 'اعلان‌ها' : 'Alerts'}
              </button>
            )}
          </div>
        )}
        {/* Authentic XP Circular Collapsible System Tray Chevron (< / >) */}
        {isXP && !isCompactViewport && (
          <button
            type="button"
            data-testid="xp-tray-chevron-btn"
            title={xpTrayExpanded ? 'Hide inactive icons' : 'Show hidden icons'}
            onClick={() => setXpTrayExpanded((v) => !v)}
            className="w-4 h-4 rounded-full bg-white/25 hover:bg-white/40 border border-white/60 flex items-center justify-center cursor-pointer shrink-0"
          >
            <svg width="8" height="8" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={xpTrayExpanded ? 'M3.5 2l3 3-3 3' : 'M6.5 2l-3 3 3 3'} />
            </svg>
          </button>
        )}
        {/* Taskbar Language Bar (FA / EN) */}
        <button
          type="button"
          data-testid="tray-lang-bar"
          title={isFa ? 'تغییر زبان (فارسی / English)' : 'Switch Language (FA / EN)'}
          onClick={() => setLang(isFa ? 'en' : 'fa')}
          className={
            isCompactViewport || (isXP && !xpTrayExpanded)
              ? 'hidden'
              : isClassic
                ? 'px-1 py-0 bg-[#000080] text-white text-[10px] font-bold cursor-pointer'
                : isXP
                  ? 'px-1.5 py-0.5 bg-[#0A246A]/85 hover:bg-[#0A246A] text-white rounded-xs text-[10px] font-bold border border-white/35 cursor-pointer'
                  : isAero
                    ? 'px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[10px] font-bold border border-white/35 cursor-pointer'
                    : 'px-1.5 py-0.5 rounded hover:bg-white/15 text-[10px] font-bold cursor-pointer'
          }
        >
          {isFa ? 'FA' : 'EN'}
        </button>

        {/* Safely Remove Hardware USB Icon (XP / Vista / 7 + modern hover option) */}
        {(isXP || isAero || era === '10' || era === '11') && !(isXP && !xpTrayExpanded) && (
          <button
            type="button"
            data-testid="tray-usb-btn"
            title={
              usbInserted
                ? isFa
                  ? 'جداسازی امن فلش مموری (E:)'
                  : 'Safely Remove Hardware (E:)'
                : isFa
                  ? 'اتصال فلش مموری (E:)'
                  : 'Insert USB Drive (E:)'
            }
            onClick={() => togglePanel('usb')}
            className="p-0.5 rounded hover:bg-white/20 cursor-pointer flex items-center"
          >
            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
              <rect
                x="3"
                y="7"
                width="10"
                height="5"
                rx="1"
                fill={usbInserted ? '#CBD5E1' : '#64748B'}
                stroke="#0F172A"
                strokeWidth="1"
              />
              <circle
                cx="11.5"
                cy="4.5"
                r="3.3"
                fill={usbInserted ? '#16A34A' : '#F59E0B'}
                stroke="#FFFFFF"
                strokeWidth="0.8"
              />
              <path
                d="M11.5 2.7 L13 4.7 H10 Z"
                fill="#FFFFFF"
              />
            </svg>
          </button>
        )}

        {/* Live Blinking Dual-Monitor 56K Dial-Up Tray Icon (Win 95 / 98 SE) */}
        {era === '95' && dialUp.connected && (
          <button
            type="button"
            data-tray-button="true"
            data-testid="tray-dialup-connected-btn"
            title={`Connected at 56,000 bps (RX ${(dialUp.bytesRecv / 1024).toFixed(1)} KB / TX ${(dialUp.bytesSent / 1024).toFixed(1)} KB)`}
            onClick={() => openDialUpNetworking()}
            className="p-0.5 hover:bg-black/15 cursor-pointer flex items-center"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              {/* Rear monitor */}
              <rect x="6" y="2" width="8" height="6" fill="#0F172A" stroke="#334155" strokeWidth="0.9" />
              <rect x="7" y="3" width="6" height="4" fill={dialUp.rxBlink ? '#22D3EE' : '#0E7490'} />
              {/* Front monitor */}
              <rect x="2" y="7" width="8" height="6" fill="#0F172A" stroke="#334155" strokeWidth="0.9" />
              <rect x="3" y="8" width="6" height="4" fill={dialUp.txBlink ? '#38BDF8' : '#0369A1'} />
              <line x1="6" y1="14" x2="12" y2="14" stroke="#475569" strokeWidth="1" />
            </svg>
          </button>
        )}

        {/* Phase 5A-R3: Live Tray Status Badges (Airplane / DND / Energy Saver) & Era Security Shield */}
        <SystemTrayStatusBadges />
        <SystemTraySecurityIcon era={era} />

        {/* Win 8 Charms button */}
        {era === '8' && onToggleWin8Charms && (
          <button
            type="button"
            data-testid="win8-charms-btn"
            title="Open Charms Bar"
            onClick={onToggleWin8Charms}
            className="px-2 py-1 bg-white/10 hover:bg-[#2D89EF] text-[11px] cursor-pointer"
          >
            Charms
          </button>
        )}

        {/* Unified Win 11 Quick Settings Cluster (Wi-Fi + Volume + Battery) */}
        {isWin11 && !isCompactViewport ? (
          <button
            type="button"
            data-tray-button="true"
            data-testid="win11-quick-settings-cluster"
            title={isFa ? 'تنظیمات سریع (Wi-Fi · صدا · باتری)' : 'Quick settings (Wi-Fi · Volume · Battery)'}
            onClick={(e) => {
              e.stopPropagation();
              togglePanel('quick');
            }}
            className={`px-2 h-8 rounded-md flex items-center gap-2 cursor-pointer transition-colors ${
              activePanel === 'quick' ? 'bg-white/20' : 'hover:bg-white/15'
            }`}
          >
            {sysSettings.airplaneMode ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={sysSettings.wifiEnabled ? 'currentColor' : '#EF4444'} strokeWidth="2" aria-hidden="true">
                <path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0" />
                <circle cx="12" cy="20" r="1.2" fill="currentColor" />
              </svg>
            )}
            <VolumeSpeakerGlyph muted={sysSettings.volMaster === 0 || !sysSettings.systemSoundsEnabled} volume={sysSettings.volMaster} size={14} />
            <svg width="15" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="2" y="7" width="16" height="10" rx="2" />
              <path d="M22 11v2" />
              <rect x="4.5" y="9.5" width="9.5" height="5" fill={sysSettings.energySaver ? '#22C55E' : 'currentColor'} stroke="none" />
            </svg>
          </button>
        ) : (
          <>
            {/* Network Tray Icon */}
            {!isClassic && !(isXP && !xpTrayExpanded) && (
              <button
                type="button"
                data-testid="tray-network-btn"
                title={isFa ? 'شبکه و اینترنت' : 'Network & Internet'}
                onClick={() => togglePanel('network')}
                className={`${isCompactViewport ? 'hidden' : 'flex'} p-1 rounded hover:bg-white/20 cursor-pointer items-center`}
              >
                {sysSettings.airplaneMode ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={sysSettings.wifiEnabled ? 'currentColor' : '#EF4444'} strokeWidth="2" aria-hidden="true">
                    <path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0" />
                    <circle cx="12" cy="20" r="1.2" fill="currentColor" />
                  </svg>
                )}
              </button>
            )}

            {/* Power / Battery Tray Icon */}
            {(isAero || era === '8' || era === '10') && (
              <button
                type="button"
                data-testid="tray-power-btn"
                title={isFa ? 'باتری و انرژی' : 'Battery & Power'}
                onClick={() => togglePanel('power')}
                className={`${isCompactViewport ? 'hidden' : 'flex'} p-1 rounded hover:bg-white/20 cursor-pointer items-center`}
              >
                <svg width="15" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="2" y="7" width="16" height="10" rx="2" />
                  <path d="M22 11v2" />
                  <rect x="4.5" y="9.5" width="9.5" height="5" fill={sysSettings.energySaver ? '#22C55E' : 'currentColor'} stroke="none" />
                </svg>
              </button>
            )}

            {/* Volume Trigger */}
            <button
              type="button"
              data-testid="tray-volume-btn"
              title={isFa ? 'میکسر صدا' : 'Volume Mixer'}
              onClick={() => togglePanel('volume')}
              className={`${isCompactViewport ? 'hidden' : 'flex'} p-1 rounded hover:bg-white/20 cursor-pointer items-center`}
            >
              <VolumeSpeakerGlyph muted={sysSettings.volMaster === 0 || !sysSettings.systemSoundsEnabled} volume={sysSettings.volMaster} size={14} />
            </button>
          </>
        )}

        {/* Clock Button */}
        <button
          type="button"
          data-testid="taskbar-clock"
          title={fullDateTooltip}
          onClick={() => togglePanel('clock')}
          className={
            era === '1.0'
              ? 'px-2 py-0.5 bg-white text-black border-2 border-black text-xs font-bold cursor-pointer'
              : era === '95' || isXP
                ? 'text-[11px] whitespace-nowrap cursor-pointer px-1 hover:underline'
                : 'text-[11px] leading-tight text-center px-1.5 py-0.5 rounded hover:bg-white/15 cursor-pointer'
          }
        >
          {era === '1.0' || era === '95' || isXP ? (
            <span>{effectiveTimeText}</span>
          ) : (
            <div className="flex flex-col items-center leading-tight">
              <span>{effectiveTimeText}</span>
              <span className="text-[10px] opacity-80">{effectiveDateText}</span>
            </div>
          )}
        </button>

        {/* Win 10 Action Center & Win 11 Notification Bell */}
        {(era === '10' || era === '11') && (
          <button
            type="button"
            data-tray-button="true"
            data-testid={era === '10' ? 'win10-action-center-btn' : 'win11-notif-bell-btn'}
            title={isFa ? 'مرکز اعلان‌ها' : era === '10' ? 'Action Center' : 'Notifications'}
            onClick={(e) => {
              e.stopPropagation();
              setActivePanel(null);
              setStartOpen(false);
              toggleNotificationDrawer();
            }}
            className="px-2 h-full hover:bg-white/15 flex items-center justify-center cursor-pointer relative"
          >
            {era === '10' ? (
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 2.5 H14 V11.5 H6 L2.5 14.5 V11.5 H2 Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" strokeLinecap="round" />
              </svg>
            )}
            {(unreadCount > 0 || (era === '10' && win10NotifCount > 0)) && (
              <span className="absolute top-1.5 right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#0078D4] text-white text-[9px] font-bold flex items-center justify-center">
                {Math.min(9, unreadCount || win10NotifCount)}
              </span>
            )}
          </button>
        )}

        {/* Aero Peek / Show Desktop Sliver (Win Vista, 7, 8/8.1, 10, 11) */}
        {(isAero || era === '8' || era === '10' || era === '11') && (
          <button
            type="button"
            data-tray-button="true"
            data-testid={
              era === 'vista'
                ? 'vista-aero-peek'
                : era === '7'
                  ? 'win7-aero-peek'
                  : 'show-desktop-sliver'
            }
            title={isFa ? 'نمایش دسکتاپ / Aero Peek' : 'Show desktop / Aero Peek'}
            onMouseEnter={() => {
              if (!sysSettings.aeroPeekEnabled) return;
              if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
              peekTimerRef.current = window.setTimeout(() => {
                setAeroPeek('desktop');
              }, 250);
            }}
            onMouseLeave={() => {
              if (peekTimerRef.current) {
                window.clearTimeout(peekTimerRef.current);
                peekTimerRef.current = null;
              }
              setAeroPeek(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (peekTimerRef.current) {
                window.clearTimeout(peekTimerRef.current);
                peekTimerRef.current = null;
              }
              setAeroPeek(null);
              const wm = useWindowManager.getState();
              const visibleWins = wm.windows.filter((w) => !w.minimized);
              if (visibleWins.length > 0) {
                savedMinRef.current = visibleWins.map((w) => w.id);
                minimizeAll();
              } else if (savedMinRef.current.length > 0) {
                for (const id of savedMinRef.current) {
                  wm.restore(id);
                }
                savedMinRef.current = [];
              }
            }}
            className={
              isAero
                ? 'w-3 h-full border-l border-white/55 bg-white/15 hover:bg-sky-200/40 cursor-pointer transition-colors'
                : 'w-2 h-full border-l border-white/25 hover:bg-white/25 cursor-pointer transition-colors'
            }
          />
        )}
      </div>
    </>
  );
};
