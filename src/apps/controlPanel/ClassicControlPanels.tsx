/**
 * Phase 5A-2: 4 Completely Separate, Ground-Up, Historically Authentic Control Panels:
 * - Win1ControlPanel (1985 CONTROL.EXE — compact utility, NO icon grid, NO security center)
 * - Win31ControlPanel (1992 — 11 bespoke 16-bit SVG icons opening beveled applets, NO security center)
 * - Win9xControlPanel (1995 vs 98 SE — Explorer chrome + WebView sidebar in 98 SE ONLY, 12 icons, NO security center)
 * - WinXpControlPanel (2001–04 — Luna Category & Classic views + XP SP2 Windows Security Center!)
 */
import React, { useEffect, useState } from 'react';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import { playPcSpeakerBell, playSnapPop } from '../../browser/retroBrowserAudio';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  useSystemSettings,
  type Win31ColorSchemeOption,
} from '../../system/systemSettingsStore';
import {
  AddRemoveProgramsApplet,
  DateTimeApplet,
  Desktop31Applet,
  DisplayAndColorApplet,
  FontsApplet,
  KeyboardApplet,
  Modems56kApplet,
  MouseApplet,
  PortsPrinters386Applet,
  PowerRegionalInternetApplet,
  SoundsApplet,
  SystemDeviceManagerApplet,
  UserAccountsApplet,
  XP_SEC_EVENT,
  XpSecurityCenterApplet,
  getXpSecurityOverallStatus,
  loadXpSecurityState,
  type ClassicAppletContext,
} from './ClassicApplets';
import {
  Win31Icon,
  Win9xIcon,
  WinXpIcon,
  type Win31IconKind,
  type Win9xIconKind,
  type WinXpIconKind,
} from './ClassicControlIcons';

export interface ClassicControlPanelRouterProps extends Omit<ClassicAppletContext, 'onClose'> {
  initialSection?: string;
}

/* ============================================================================
 * 1. WINDOWS 1.0 (1985 — CONTROL.EXE)
 * Authentic compact single-panel utility (historically NO icon grid!)
 * ============================================================================ */
const WIN1_COLORS = [
  { id: 'teal', name: 'Cyan / Black (Default)', bg: '#00AAAA', fg: '#000000', bar: '#0000AA', barFg: '#FFFFFF' },
  { id: 'cga', name: 'CGA Magenta / White', bg: '#FF55FF', fg: '#000000', bar: '#000000', barFg: '#FFFFFF' },
  { id: 'mono', name: 'Hercules Monochrome', bg: '#FFFFFF', fg: '#000000', bar: '#000000', barFg: '#FFFFFF' },
  { id: 'amber', name: 'Amber CRT', bg: '#1A1000', fg: '#FFB000', bar: '#FFB000', barFg: '#000000' },
];

export const Win1ControlPanel: React.FC<Omit<ClassicAppletContext, 'onClose'>> = (props) => {
  const [now, setNow] = useState(() => new Date());
  const [hourOffset, setHourOffset] = useState(0);
  const [blinkRate, setBlinkRate] = useState(450);
  const [cursorOn, setCursorOn] = useState(true);
  const [dblRate, setDblRate] = useState(50);
  const [dblFlash, setDblFlash] = useState(false);
  const [openMenu, setOpenMenu] = useState<null | 'install' | 'setup' | 'prefs'>(null);
  const [menuDialog, setMenuDialog] = useState<null | 'connections' | 'printer' | 'font' | 'colors' | 'mouse' | 'country'>(null);
  const [cgaId, setCgaId] = useState('teal');
  const [comPort, setComPort] = useState('COM1');
  const [printer, setPrinter] = useState('IBM Graphics Printer on LPT1:');
  const [win1Font, setWin1Font] = useState('Helv 10');
  const [swapMouse, setSwapMouse] = useState(false);
  const [country, setCountry] = useState(props.isFa ? 'Iran (fa-IR)' : 'United States (en-US)');

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setCursorOn((v) => !v), Math.max(180, blinkRate));
    return () => window.clearInterval(t);
  }, [blinkRate]);

  const shown = new Date(now.getTime() + hourOffset * 3600000);
  const color = WIN1_COLORS.find((c) => c.id === cgaId) ?? WIN1_COLORS[0];

  return (
    <div
      dir={props.isFa ? 'rtl' : 'ltr'}
      data-testid="win1-control-panel"
      className="h-full w-full flex flex-col bg-white text-black font-mono text-xs border border-black select-none overflow-hidden"
    >
      {/* 1985 Sharp Monochrome Control Styling */}
      <style>{`
        .win1-range { -webkit-appearance: none; appearance: none; width: 100%; height: 10px; background: #FFFFFF; border: 1.5px solid #000000; border-radius: 0; outline: none; cursor: pointer; }
        .win1-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 12px; height: 16px; background: #000000; border: 1px solid #000000; border-radius: 0; cursor: pointer; }
        .win1-range::-moz-range-thumb { width: 12px; height: 16px; background: #000000; border: 1px solid #000000; border-radius: 0; cursor: pointer; }
      `}</style>

      {/* 1985 Top Menu Bar with Real Dropdowns */}
      <div className="shrink-0 relative flex items-center gap-2 px-2 py-1 border-b border-black bg-white z-20">
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'install' ? null : 'install'))}
            className={`px-1.5 py-0.5 cursor-pointer ${openMenu === 'install' ? 'bg-black text-white' : 'hover:bg-black hover:text-white'}`}
          >
            Installation
          </button>
          {openMenu === 'install' && (
            <div className="absolute start-0 top-full mt-0.5 w-48 bg-white border-2 border-black shadow-[3px_3px_0_#000] z-30">
              <button
                type="button"
                onClick={() => { setMenuDialog('printer'); setOpenMenu(null); }}
                className="w-full text-start px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Add New Printer...
              </button>
              <button
                type="button"
                onClick={() => { setMenuDialog('font'); setOpenMenu(null); }}
                className="w-full text-start px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Add Font (Helv / Tms Rmn)...
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'setup' ? null : 'setup'))}
            className={`px-1.5 py-0.5 cursor-pointer ${openMenu === 'setup' ? 'bg-black text-white' : 'hover:bg-black hover:text-white'}`}
          >
            Setup
          </button>
          {openMenu === 'setup' && (
            <div className="absolute start-0 top-full mt-0.5 w-52 bg-white border-2 border-black shadow-[3px_3px_0_#000] z-30">
              <button
                type="button"
                onClick={() => { setMenuDialog('connections'); setOpenMenu(null); }}
                className="w-full text-start px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Connections (COM1: 2400)...
              </button>
              <button
                type="button"
                onClick={() => { setMenuDialog('printer'); setOpenMenu(null); }}
                className="w-full text-start px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Printer (LPT1)...
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'prefs' ? null : 'prefs'))}
            className={`px-1.5 py-0.5 cursor-pointer ${openMenu === 'prefs' ? 'bg-black text-white' : 'hover:bg-black hover:text-white'}`}
          >
            Preferences
          </button>
          {openMenu === 'prefs' && (
            <div className="absolute start-0 top-full mt-0.5 w-52 bg-white border-2 border-black shadow-[3px_3px_0_#000] z-30">
              <button
                type="button"
                onClick={() => { setMenuDialog('colors'); setOpenMenu(null); }}
                className="w-full text-start px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Screen Colors (CGA / EGA)
              </button>
              <button
                type="button"
                onClick={() => { setMenuDialog('mouse'); setOpenMenu(null); }}
                className="w-full text-start px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Mouse...
              </button>
              <button
                type="button"
                onClick={() => { setMenuDialog('country'); setOpenMenu(null); }}
                className="w-full text-start px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Country Settings...
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3" style={{ background: color.bg, color: color.fg }}>
        {/* Compact Main CONTROL.EXE Panel */}
        <div className="max-w-lg mx-auto bg-white text-black border-2 border-black shadow-[4px_4px_0_#000]">
          <div
            className="px-2 py-1 font-bold text-center border-b-2 border-black"
            style={{ background: color.bar, color: color.barFg }}
          >
            CONTROL.EXE — Windows 1.01 (1985)
          </div>

          <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Time & Date Steppers */}
            <div className="border border-black p-2 space-y-1.5">
              <div className="font-bold border-b border-black pb-0.5">
                {props.isFa ? 'زمان و تاریخ' : 'Time / Date'}
              </div>
              <div className="text-sm font-bold text-center py-1 bg-[#EAEAEA] border border-black">
                {shown.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <div className="text-center text-[11px]">{shown.toLocaleDateString('en-US')}</div>
              <div className="flex justify-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setHourOffset((h) => h - 1)}
                  className="px-2 py-0.5 border border-black bg-[#DDDDDD] hover:bg-black hover:text-white cursor-pointer"
                >
                  -1 Hr
                </button>
                <button
                  type="button"
                  onClick={() => setHourOffset((h) => h + 1)}
                  className="px-2 py-0.5 border border-black bg-[#DDDDDD] hover:bg-black hover:text-white cursor-pointer"
                >
                  +1 Hr
                </button>
              </div>
            </div>

            {/* Cursor Blink Rate */}
            <div className="border border-black p-2 space-y-1.5">
              <div className="font-bold border-b border-black pb-0.5">
                {props.isFa ? 'سرعت چشمک‌زن نشانگر' : 'Cursor Blink'}
              </div>
              <div className="text-[10px] flex justify-between">
                <span>Slow</span>
                <span>{blinkRate}ms</span>
                <span>Fast</span>
              </div>
              <input
                type="range"
                min={180}
                max={950}
                step={20}
                value={blinkRate}
                onChange={(e) => setBlinkRate(Number(e.target.value))}
                className="win1-range"
              />
              <div className="h-8 bg-black text-[#00FF66] flex items-center justify-center text-sm font-bold border border-black">
                C:\&gt; <span className="inline-block w-2.5 h-4 ms-1" style={{ background: cursorOn ? '#00FF66' : 'transparent' }} />
              </div>
            </div>

            {/* Double-Click Speed */}
            <div className="border border-black p-2 space-y-1.5 sm:col-span-2">
              <div className="font-bold border-b border-black pb-0.5">
                {props.isFa ? 'سرعت دابل‌کلیک (Double Click)' : 'Double Click'}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[140px]">
                  <div className="text-[10px] flex justify-between">
                    <span>Slow</span>
                    <span>{dblRate}%</span>
                    <span>Fast</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={dblRate}
                    onChange={(e) => setDblRate(Number(e.target.value))}
                    className="win1-range"
                  />
                </div>
                <button
                  type="button"
                  onDoubleClick={() => {
                    setDblFlash((v) => !v);
                    playPcSpeakerBell(props.muted);
                  }}
                  className={`px-4 py-2 border-2 border-black font-bold cursor-pointer ${
                    dblFlash ? 'bg-black text-white' : 'bg-[#DDDDDD] text-black'
                  }`}
                >
                  {props.isFa ? 'تست دابل‌کلیک' : 'TEST BOX'}
                </button>
              </div>
            </div>
          </div>

          {/* Inline 1985 Menu Dialogs */}
          {menuDialog === 'connections' && (
            <div className="mx-3 mb-3 p-2.5 border-2 border-black bg-[#F5F5F5] space-y-1.5">
              <div className="flex items-center justify-between font-bold">
                <span>Setup — Connections (COM / LPT)</span>
                <button type="button" onClick={() => setMenuDialog(null)} className="px-1.5 border border-black bg-white cursor-pointer">X</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['COM1', 'COM2', 'LPT1', 'LPT2'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setComPort(p)}
                    className={`px-2 py-0.5 border border-black cursor-pointer ${comPort === p ? 'bg-black text-white' : 'bg-white'}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="text-[10.5px]">Active Port: {comPort}: (2400 Baud, 8-N-1)</div>
            </div>
          )}

          {menuDialog === 'printer' && (
            <div className="mx-3 mb-3 p-2.5 border-2 border-black bg-[#F5F5F5] space-y-1.5">
              <div className="flex items-center justify-between font-bold">
                <span>Installation — Add/Delete Printer</span>
                <button type="button" onClick={() => setMenuDialog(null)} className="px-1.5 border border-black bg-white cursor-pointer">X</button>
              </div>
              <select
                value={printer}
                onChange={(e) => setPrinter(e.target.value)}
                className="w-full bg-white border border-black px-2 py-1 rounded-none"
              >
                <option>Epson FX-80 Dot Matrix on LPT1:</option>
                <option>HP LaserJet Plus on LPT1:</option>
                <option>IBM Graphics Printer on LPT1:</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  playPcSpeakerBell(props.muted);
                  emitOsNotification({
                    title: 'CONTROL.EXE',
                    body: `Default printer set: ${printer}`,
                    appName: 'Windows 1.0',
                    iconKind: 'system',
                  });
                }}
                className="px-2.5 py-0.5 border border-black bg-white hover:bg-black hover:text-white cursor-pointer"
              >
                Set Default
              </button>
            </div>
          )}

          {menuDialog === 'font' && (
            <div className="mx-3 mb-3 p-2.5 border-2 border-black bg-[#F5F5F5] space-y-1.5">
              <div className="flex items-center justify-between font-bold">
                <span>Installation — Add Font</span>
                <button type="button" onClick={() => setMenuDialog(null)} className="px-1.5 border border-black bg-white cursor-pointer">X</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Helv 8/10/12', 'Tms Rmn', 'Courier'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setWin1Font(f)}
                    className={`px-2 py-0.5 border border-black cursor-pointer ${win1Font === f ? 'bg-black text-white' : 'bg-white'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="p-2 border border-black bg-white text-[11px]" style={{ fontFamily: win1Font.startsWith('Tms') ? 'serif' : win1Font === 'Courier' ? 'monospace' : 'sans-serif' }}>
                Sample [{win1Font}]: The quick brown fox jumps over the lazy dog.
              </div>
            </div>
          )}

          {menuDialog === 'mouse' && (
            <div className="mx-3 mb-3 p-2.5 border-2 border-black bg-[#F5F5F5] space-y-1.5">
              <div className="flex items-center justify-between font-bold">
                <span>Preferences — Mouse</span>
                <button type="button" onClick={() => setMenuDialog(null)} className="px-1.5 border border-black bg-white cursor-pointer">X</button>
              </div>
              <button
                type="button"
                onClick={() => setSwapMouse((v) => !v)}
                className="flex items-center gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-black bg-white font-bold text-[10px] leading-none">
                  {swapMouse ? 'X' : ''}
                </span>
                <span>Swap left/right mouse buttons</span>
              </button>
              <div className="text-[10.5px]">Double-Click sensitivity: {dblRate}%</div>
            </div>
          )}

          {menuDialog === 'country' && (
            <div className="mx-3 mb-3 p-2.5 border-2 border-black bg-[#F5F5F5] space-y-1.5">
              <div className="flex items-center justify-between font-bold">
                <span>Preferences — Country Settings</span>
                <button type="button" onClick={() => setMenuDialog(null)} className="px-1.5 border border-black bg-white cursor-pointer">X</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'United States (en-US)', lang: 'en' as const },
                  { label: 'Iran (fa-IR)', lang: 'fa' as const },
                ].map((ct) => (
                  <button
                    key={ct.label}
                    type="button"
                    onClick={() => { setCountry(ct.label); props.setLang(ct.lang); }}
                    className={`px-2 py-0.5 border border-black cursor-pointer ${country === ct.label ? 'bg-black text-white' : 'bg-white'}`}
                  >
                    {ct.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {menuDialog === 'colors' && (
            <div className="mx-3 mb-3 p-2.5 border-2 border-black bg-[#F5F5F5] space-y-1.5">
              <div className="font-bold">Preferences — Screen Colors (CGA / EGA)</div>
              <div className="grid grid-cols-2 gap-1.5">
                {WIN1_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCgaId(c.id)}
                    className={`px-2 py-1 border border-black text-start cursor-pointer flex items-center gap-1.5 ${
                      cgaId === c.id ? 'bg-black text-white font-bold' : 'bg-white'
                    }`}
                  >
                    <span className="w-3 h-3 border border-black shrink-0" style={{ background: c.bg }} />
                    <span className="truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Compact CRT Control Strip (1985 Blocky Checkbox) */}
          <div className="px-3 py-2 border-t border-black bg-[#EAEAEA] flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <button
              type="button"
              role="checkbox"
              aria-checked={props.crtEnabled}
              onClick={() => props.setCrtEnabled(!props.crtEnabled)}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 border-[1.5px] border-black bg-white font-bold text-[10px] leading-none">
                {props.crtEnabled ? 'X' : ''}
              </span>
              <span>CRT Scanlines</span>
            </button>
            <button
              type="button"
              onClick={() => {
                props.setBezelEnabled(true);
                props.onTriggerDegauss();
              }}
              className="px-2 py-0.5 border border-black bg-white hover:bg-black hover:text-white cursor-pointer"
            >
              DEGAUSS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. WINDOWS 3.1 (1992 — 11 Bespoke 16-bit Pixel SVG Icons)
 * ============================================================================ */
const WIN31_ITEMS: Array<{ id: Win31IconKind; label: string; labelFa: string; desc: string }> = [
  { id: 'color', label: 'Color', labelFa: 'رنگ‌ها', desc: 'Changes screen colors & Hot Dog Stand scheme' },
  { id: 'fonts', label: 'Fonts', labelFa: 'فونت‌ها', desc: 'Adds and previews bitmap & TrueType fonts' },
  { id: 'ports', label: 'Ports', labelFa: 'پورت‌ها', desc: 'Configures COM1–COM4 serial ports' },
  { id: 'mouse', label: 'Mouse', labelFa: 'ماوس', desc: 'Adjusts double-click speed and pointer trails' },
  { id: 'desktop', label: 'Desktop', labelFa: 'دسکتاپ', desc: 'Selects wallpaper pattern and screen saver' },
  { id: 'keyboard', label: 'Keyboard', labelFa: 'کیبورد', desc: 'Adjusts key repeat delay and rate' },
  { id: 'printers', label: 'Printers', labelFa: 'چاپگرها', desc: 'Configures HP LaserJet III & LPT1:' },
  { id: 'international', label: 'International', labelFa: 'زبان/منطقه', desc: 'Changes date, time & FA/EN language' },
  { id: 'datetime', label: 'Date/Time', labelFa: 'تاریخ/ساعت', desc: 'Displays analog clock and system date' },
  { id: 'enhanced386', label: '386 Enhanced', labelFa: 'حالت ۳۸۶', desc: 'Configures 386 virtual memory swap file' },
  { id: 'sound', label: 'Sound', labelFa: 'صدا', desc: 'Tests TADA.WAV, CHORD.WAV & CHIMES.WAV' },
];

const WIN31_LIVE_SCHEMES: Array<{
  id: Win31ColorSchemeOption;
  label: string;
  labelFa: string;
  desktop: string;
  activeBar: string;
  activeFg: string;
  inactiveBar: string;
  inactiveFg: string;
  windowBg: string;
  frame: string;
}> = [
  {
    id: 'default',
    label: 'Windows Default',
    labelFa: 'پیش‌فرض ویندوز',
    desktop: '#008080',
    activeBar: '#000080',
    activeFg: '#FFFFFF',
    inactiveBar: '#808080',
    inactiveFg: '#C0C0C0',
    windowBg: '#FFFFFF',
    frame: '#C0C0C0',
  },
  {
    id: 'hotdog',
    label: 'Hot Dog Stand',
    labelFa: 'هات‌داگ استند (Hot Dog Stand)',
    desktop: '#FFFF00',
    activeBar: '#FF0000',
    activeFg: '#FFFFFF',
    inactiveBar: '#000000',
    inactiveFg: '#FFFF00',
    windowBg: '#FFFFFF',
    frame: '#FFFF00',
  },
  {
    id: 'plasma',
    label: 'Plasma Power Saver',
    labelFa: 'پلاسما (Plasma Power Saver)',
    desktop: '#800080',
    activeBar: '#FF00FF',
    activeFg: '#000000',
    inactiveBar: '#4B0082',
    inactiveFg: '#FFFFFF',
    windowBg: '#FFFFFF',
    frame: '#C0C0C0',
  },
  {
    id: 'fluorescent',
    label: 'Fluorescent',
    labelFa: 'فلورسنت (Fluorescent)',
    desktop: '#00FF00',
    activeBar: '#000000',
    activeFg: '#00FF00',
    inactiveBar: '#FF00FF',
    inactiveFg: '#000000',
    windowBg: '#FFFFFF',
    frame: '#C0C0C0',
  },
];

const Win31ColorSchemeApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const { settings, update } = useSystemSettings();
  const activeId = settings.win31ColorScheme ?? 'default';
  const current = WIN31_LIVE_SCHEMES.find((s) => s.id === activeId) ?? WIN31_LIVE_SCHEMES[0];

  const selectScheme = (id: Win31ColorSchemeOption) => {
    playSnapPop(ctx.muted);
    update({ win31ColorScheme: id });
  };

  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      data-testid="win31-color-applet"
      className="h-full w-full flex flex-col bg-[#C0C0C0] text-black text-[11px] overflow-hidden border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]"
      style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'MS Sans Serif, Arial, sans-serif' }}
    >
      <div
        className="shrink-0 px-2.5 py-1 flex items-center justify-between font-bold"
        style={{ background: current.activeBar, color: current.activeFg }}
      >
        <span>{ctx.isFa ? 'رنگ‌ها (Color — Windows 3.1)' : 'Color (Windows 3.1)'}</span>
        <button
          type="button"
          onClick={ctx.onClose}
          className="w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[10px] leading-none cursor-pointer font-bold"
          aria-label="Close Color"
        >
          ×
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        <div
          className="border-2 border-black p-3 h-36 relative flex flex-col justify-between shadow-inner"
          style={{ background: current.desktop }}
        >
          <div className="w-40 border border-black shadow" style={{ background: current.frame }}>
            <div className="px-1.5 py-0.5 text-[9px] font-bold" style={{ background: current.inactiveBar, color: current.inactiveFg }}>
              Inactive Window
            </div>
            <div className="px-2 py-1 text-[9px] bg-white text-black">Program Manager</div>
          </div>

          <div className="w-48 border-2 border-black self-end -mt-10 shadow-[2px_2px_0_#000]" style={{ background: current.frame }}>
            <div className="px-1.5 py-0.5 text-[9px] font-bold flex justify-between" style={{ background: current.activeBar, color: current.activeFg }}>
              <span>Active Window</span>
              <span>-</span>
            </div>
            <div className="px-2 py-2.5 text-[10px] font-bold text-black" style={{ background: current.windowBg }}>
              {current.label}
            </div>
          </div>
        </div>

        <fieldset className="border border-[#808080] p-2.5 space-y-2">
          <legend className="px-1 font-bold">
            {ctx.isFa ? 'طرح رنگی زنده ۱۹۹۲ (Color Schemes)' : 'Live Color Schemes (1992)'}
          </legend>
          <select
            data-testid="win31-scheme-select"
            value={activeId}
            onChange={(e) => selectScheme(e.target.value as Win31ColorSchemeOption)}
            className="w-full bg-white border border-black px-2 py-1 text-[11px]"
          >
            {WIN31_LIVE_SCHEMES.map((s) => (
              <option key={s.id} value={s.id}>
                {ctx.isFa ? s.labelFa : s.label}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-1.5">
            {WIN31_LIVE_SCHEMES.map((s) => (
              <button
                key={s.id}
                type="button"
                data-testid={`win31-scheme-btn-${s.id}`}
                onClick={() => selectScheme(s.id)}
                className={`px-2 py-1.5 text-[10.5px] border-t-2 border-l-2 border-r-2 border-b-2 flex items-center gap-1.5 cursor-pointer ${
                  activeId === s.id
                    ? 'border-t-[#404040] border-l-[#404040] border-r-white border-b-white bg-[#DFDFDF] font-bold'
                    : 'border-t-white border-l-white border-r-[#404040] border-b-[#404040] bg-[#C0C0C0]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 border border-black shrink-0 inline-block"
                  style={{ background: `linear-gradient(135deg, ${s.desktop} 50%, ${s.activeBar} 50%)` }}
                />
                <span className="truncate">{s.label}</span>
              </button>
            ))}
          </div>

          <div className="pt-1 text-[10px] text-[#333]">
            {ctx.isFa
              ? 'تغییر طرح بلافاصله روی دسکتاپ و نوار عنوان پنجره‌های ویندوز ۳.۱ اعمال می‌شود.'
              : 'Changes apply instantly to the live Windows 3.1 desktop & window titlebars.'}
          </div>
        </fieldset>
      </div>

      <div className="shrink-0 px-3 py-2 border-t border-[#808080]/50 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          data-testid="win31-restore-default-scheme"
          onClick={() => {
            selectScheme('default');
            emitOsNotification({
              title: ctx.isFa ? 'طرح پیش‌فرض بازیابی شد' : 'Windows Default Restored',
              body: 'Teal (#008080) & Navy (#000080)',
              appName: 'Windows 3.1 Color',
              iconKind: 'system',
            });
          }}
          className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer"
        >
          {ctx.isFa ? 'بازنشانی پیش‌فرض' : 'Restore Windows Default'}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              emitOsNotification({
                title: ctx.isFa ? 'رنگ ویندوز ۳.۱ ذخیره شد' : 'Windows 3.1 Color Saved',
                body: current.label,
                appName: 'Control Panel',
                iconKind: 'system',
              });
              ctx.onClose();
            }}
            className="px-3 py-1 bg-[#C0C0C0] font-bold border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-black border-b-black cursor-pointer"
          >
            {ctx.isFa ? 'تأیید' : 'OK'}
          </button>
          <button
            type="button"
            onClick={ctx.onClose}
            className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
          >
            {ctx.isFa ? 'بازگشت' : 'Back'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const Win31ControlPanel: React.FC<
  Omit<ClassicAppletContext, 'onClose'> & { initialSection?: string }
> = (props) => {
  const [active, setActive] = useState<Win31IconKind | null>(() =>
    props.initialSection === 'device-manager' ? 'enhanced386' : null,
  );
  const [hovered, setHovered] = useState<string>('Choose an icon to configure Windows 3.1.');
  const [menuOpen, setMenuOpen] = useState<null | 'settings' | 'help'>(null);
  const [helpBanner, setHelpBanner] = useState<null | 'contents' | 'about'>(null);

  const ctx: ClassicAppletContext = { ...props, onClose: () => setActive(null) };

  if (active) {
    if (active === 'color') return <Win31ColorSchemeApplet ctx={ctx} />;
    if (active === 'fonts') return <FontsApplet ctx={ctx} />;
    if (active === 'ports') return <PortsPrinters386Applet ctx={ctx} mode="ports" />;
    if (active === 'mouse') return <MouseApplet ctx={ctx} />;
    if (active === 'desktop') return <Desktop31Applet ctx={ctx} />;
    if (active === 'keyboard') return <KeyboardApplet ctx={ctx} />;
    if (active === 'printers') return <PortsPrinters386Applet ctx={ctx} mode="printers" />;
    if (active === 'international') return <PortsPrinters386Applet ctx={ctx} mode="international" />;
    if (active === 'datetime') return <DateTimeApplet ctx={ctx} />;
    if (active === 'enhanced386') return <PortsPrinters386Applet ctx={ctx} mode="enhanced386" />;
    return <SoundsApplet ctx={ctx} />;
  }

  return (
    <div
      dir={props.isFa ? 'rtl' : 'ltr'}
      data-testid="win31-control-panel"
      className="h-full w-full flex flex-col bg-[#C0C0C0] text-black text-[11px] select-none overflow-hidden border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]"
      style={{ fontFamily: props.isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'MS Sans Serif, Arial, sans-serif' }}
    >
      <div className="shrink-0 relative flex items-center gap-2 px-2 py-1 border-b border-[#808080] bg-[#C0C0C0] z-20">
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((m) => (m === 'settings' ? null : 'settings'))}
            className={`px-1.5 py-0.5 cursor-pointer ${menuOpen === 'settings' ? 'bg-[#000080] text-white' : 'hover:bg-[#000080] hover:text-white'}`}
          >
            <span className="underline">S</span>ettings
          </button>
          {menuOpen === 'settings' && (
            <div className="absolute start-0 top-full mt-0.5 w-44 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-md z-30 py-0.5">
              {WIN31_ITEMS.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    setMenuOpen(null);
                    playSnapPop(props.muted);
                    setActive(it.id);
                  }}
                  className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
                >
                  {props.isFa ? it.labelFa : it.label}
                </button>
              ))}
              <div className="my-0.5 border-t border-[#808080] border-b border-b-white" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(null);
                  setHelpBanner(null);
                  emitOsNotification({
                    title: 'Control Panel (1992)',
                    body: 'To close Control Panel, double-click the Control Menu box.',
                    appName: 'Windows 3.1',
                    iconKind: 'system',
                  });
                }}
                className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Exit
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((m) => (m === 'help' ? null : 'help'))}
            className={`px-1.5 py-0.5 cursor-pointer ${menuOpen === 'help' ? 'bg-[#000080] text-white' : 'hover:bg-[#000080] hover:text-white'}`}
          >
            <span className="underline">H</span>elp
          </button>
          {menuOpen === 'help' && (
            <div className="absolute start-0 top-full mt-0.5 w-48 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-md z-30 py-0.5">
              <button
                type="button"
                onClick={() => { setMenuOpen(null); setHelpBanner('contents'); }}
                className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Contents
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(null); setHelpBanner('about'); }}
                className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                About Control Panel (1992)...
              </button>
            </div>
          )}
        </div>

        <span className="ms-auto text-[10px] font-mono text-[#000080]">Windows 3.1 (1992)</span>
      </div>

      {helpBanner && (
        <div className="mx-1.5 mt-1.5 p-2 bg-[#FFFFE1] border border-black flex items-start justify-between gap-2 text-[10.5px]">
          <div>
            <div className="font-bold text-[#000080]">
              {helpBanner === 'about' ? 'About Control Panel — Windows 3.1 (1992)' : 'Control Panel Help Contents'}
            </div>
            <div>
              {helpBanner === 'about'
                ? 'Microsoft Windows 3.1 Program Manager · Windows Museum · Collector\'s Edition. All 11 classic 16-bit applets active.'
                : 'Select any icon or choose Settings to adjust Color, Fonts, Ports, Mouse, Desktop, Printers, or Sound.'}
            </div>
          </div>
          <button type="button" onClick={() => setHelpBanner(null)} className="px-2 py-0.5 bg-[#C0C0C0] border border-black cursor-pointer shrink-0">OK</button>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-white m-1.5 border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {WIN31_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setHovered(item.desc)}
              onClick={() => {
                playSnapPop(props.muted);
                setActive(item.id);
              }}
              className="flex flex-col items-center gap-1.5 p-2 hover:bg-[#000080]/10 focus:bg-[#000080] focus:text-white cursor-pointer border border-transparent hover:border-dotted hover:border-black"
            >
              <Win31Icon kind={item.id} size={34} />
              <span className="text-[11px] text-center leading-tight">
                {props.isFa ? item.labelFa : item.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="shrink-0 px-2.5 py-1 border-t border-white bg-[#C0C0C0] text-[10.5px] truncate">
        {hovered}
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. WINDOWS 95 vs WINDOWS 98 SE (12 Bespoke 256-Color SVG Icons + 98 SE WebView)
 * ============================================================================ */
const WIN9X_ITEMS: Array<{ id: Win9xIconKind; label: string; labelFa: string; desc: string; descFa: string }> = [
  { id: 'addremove', label: 'Add/Remove Programs', labelFa: 'نصب/حذف برنامه', desc: 'Installs or removes nostalgic 1990s software.', descFa: 'نصب یا حذف نرم‌افزارهای کلاسیک دهه ۹۰.' },
  { id: 'datetime', label: 'Date/Time', labelFa: 'تاریخ و ساعت', desc: 'Changes date, time, and world time zone settings.', descFa: 'تنظیم ساعت آنالوگ، تاریخ و منطقه زمانی.' },
  { id: 'display', label: 'Display', labelFa: 'صفحه‌نمایش', desc: 'Configures CRT filter, DEGAUSS, and screen mode.', descFa: 'تنظیم مانیتور CRT، دگاس و نور شب.' },
  { id: 'fonts', label: 'Fonts', labelFa: 'فونت‌ها', desc: 'Views and previews installed bitmap & TrueType fonts.', descFa: 'مشاهده و آزمایش فونت‌های کلاسیک ویندوز.' },
  { id: 'internet', label: 'Internet Options', labelFa: 'تنظیمات اینترنت', desc: 'Clears temporary cache and launches Classic Browser.', descFa: 'پاک‌سازی حافظه موقت و اجرای مرورگر کلاسیک.' },
  { id: 'keyboard', label: 'Keyboard', labelFa: 'صفحه‌کلید', desc: 'Adjusts character repeat delay and repeat rate.', descFa: 'تنظیم سرعت و تأخیر تکرار کلیدها.' },
  { id: 'modems', label: 'Modems', labelFa: 'مودم ۵۶k', desc: 'Runs AT diagnostics on USRobotics 56K Faxmodem.', descFa: 'عیب‌یابی دستورات AT مودم دایل‌آپ ۵۶k.' },
  { id: 'mouse', label: 'Mouse', labelFa: 'ماوس', desc: 'Tests double-click speed (Jack-in-the-Box) & Pointer Trails.', descFa: 'تست دابل‌کلیک Jack-in-the-Box و ردپای ماوس.' },
  { id: 'power', label: 'Power Management', labelFa: 'مدیریت برق', desc: 'Adjusts energy-saving scheme and monitor standby.', descFa: 'تنظیم الگوی مصرف انرژی سیستم.' },
  { id: 'regional', label: 'Regional Settings', labelFa: 'منطقه و زبان', desc: 'Switches live interface language (Persian / English).', descFa: 'تغییر زنده زبان کل شبیه‌ساز (فارسی / انگلیسی).' },
  { id: 'sounds', label: 'Sounds', labelFa: 'صداها', desc: 'Auditions Windows 95 / 98 SE system event chimes.', descFa: 'پخش و تست صداهای سیستم ویندوز ۹۵ و ۹۸.' },
  { id: 'system', label: 'System', labelFa: 'سیستم / دستگاه‌ها', desc: 'Opens System Properties and live Device Manager tree.', descFa: 'مشاهده مشخصات سیستم و مدیریت دستگاه‌ها.' },
];

export const Win9xControlPanel: React.FC<
  Omit<ClassicAppletContext, 'onClose'> & { initialSection?: string }
> = (props) => {
  const [active, setActive] = useState<Win9xIconKind | null>(() =>
    props.initialSection === 'device-manager' ? 'system' : null,
  );
  const [hoveredItem, setHoveredItem] = useState<(typeof WIN9X_ITEMS)[number] | null>(WIN9X_ITEMS[2]);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'large' | 'small' | 'list' | 'details'>('large');
  const [webViewOn, setWebViewOn] = useState(true);
  const is98 = props.win9xEdition === '98';

  const ctx: ClassicAppletContext = { ...props, onClose: () => setActive(null) };

  if (active) {
    if (active === 'addremove') return <AddRemoveProgramsApplet ctx={ctx} />;
    if (active === 'datetime') return <DateTimeApplet ctx={ctx} />;
    if (active === 'display') return <DisplayAndColorApplet ctx={ctx} />;
    if (active === 'fonts') return <FontsApplet ctx={ctx} />;
    if (active === 'internet') return <PowerRegionalInternetApplet ctx={ctx} mode="internet" />;
    if (active === 'keyboard') return <KeyboardApplet ctx={ctx} />;
    if (active === 'modems') return <Modems56kApplet ctx={ctx} />;
    if (active === 'mouse') return <MouseApplet ctx={ctx} />;
    if (active === 'power') return <PowerRegionalInternetApplet ctx={ctx} mode="power" />;
    if (active === 'regional') return <PowerRegionalInternetApplet ctx={ctx} mode="regional" />;
    if (active === 'sounds') return <SoundsApplet ctx={ctx} />;
    return (
      <SystemDeviceManagerApplet
        ctx={ctx}
        initialTab={props.initialSection === 'device-manager' ? 'devmgr' : 'general'}
      />
    );
  }

  return (
    <div
      dir={props.isFa ? 'rtl' : 'ltr'}
      data-testid="win9x-control-panel"
      className="h-full w-full flex flex-col bg-[#C0C0C0] text-black text-[11px] select-none overflow-hidden border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]"
      style={{ fontFamily: props.isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'Tahoma, MS Sans Serif, Arial, sans-serif' }}
    >
      {/* Classic Explorer Menu Bar */}
      <div className="shrink-0 relative flex flex-wrap items-center justify-between gap-2 px-2 py-1 border-b border-[#808080] bg-[#D4D0C8] z-20">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="px-1">File</span>
          <span className="px-1">Edit</span>
          <div className="relative">
            <button
              type="button"
              onClick={() => setViewMenuOpen((v) => !v)}
              className={`px-1.5 py-0.5 cursor-pointer ${viewMenuOpen ? 'bg-[#000080] text-white' : 'hover:bg-[#000080] hover:text-white'}`}
            >
              View
            </button>
            {viewMenuOpen && (
              <div className="absolute start-0 top-full mt-0.5 w-44 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-md z-30 py-0.5">
                {(
                  [
                    ['large', 'Large Icons'],
                    ['small', 'Small Icons'],
                    ['list', 'List'],
                    ['details', 'Details'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => { setViewMode(m); setViewMenuOpen(false); }}
                    className="w-full text-start px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex items-center gap-2"
                  >
                    <span className="w-3 inline-block font-bold">{viewMode === m ? '•' : ''}</span>
                    <span>{label}</span>
                  </button>
                ))}
                {is98 && (
                  <>
                    <div className="my-0.5 border-t border-[#808080] border-b border-b-white" />
                    <button
                      type="button"
                      onClick={() => { setWebViewOn((v) => !v); setViewMenuOpen(false); }}
                      className="w-full text-start px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex items-center gap-2"
                    >
                      <span className="w-3 inline-flex items-center justify-center">
                        {webViewOn && (
                          <svg width="9" height="9" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                            <path d="M2 6.5L4.8 9.2L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
                          </svg>
                        )}
                      </span>
                      <span>as Web Page</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          {is98 && <span className="px-1">Go</span>}
          {is98 && <span className="px-1">Favorites</span>}
          <span className="px-1">Help</span>
        </div>
        <div className="flex items-center gap-1" dir="ltr">
          <button
            type="button"
            onClick={() => props.onChangeWin9xEdition('95')}
            className={`px-2 py-0.5 text-[10px] border border-black cursor-pointer ${
              !is98 ? 'bg-[#000080] text-white font-bold' : 'bg-[#C0C0C0]'
            }`}
          >
            95
          </button>
          <button
            type="button"
            onClick={() => props.onChangeWin9xEdition('98')}
            className={`px-2 py-0.5 text-[10px] border border-black cursor-pointer ${
              is98 ? 'bg-[#000080] text-white font-bold' : 'bg-[#C0C0C0]'
            }`}
          >
            98 SE
          </button>
        </div>
      </div>

      {/* Main Content Area: Win 98 SE adds Iconic Left WebView Info Panel */}
      {is98 && webViewOn ? (
        <AdaptiveDrawerLayout
          era="95"
          drawerTitle={props.isFa ? 'کنترل پنل ۹۸ SE' : 'Control Panel Info'}
          sidebarWidthClass="w-44"
          isFa={props.isFa}
          className="flex-1 min-h-0 overflow-hidden m-1 border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white bg-white"
          sidebar={
            <aside className="flex w-44 h-full shrink-0 flex-col justify-between p-3 bg-white border-e border-[#D4D0C8] relative overflow-y-auto">
              {/* Iconic Win 98 SE Blue-Gold Wave Header Strip */}
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-2"
                style={{ background: 'linear-gradient(90deg, #E53935, #FDD835, #43A047, #1E88E5)' }}
              />
              <div className="pt-3 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Win9xIcon kind={hoveredItem?.id ?? 'system'} size={34} />
                  <div className="font-bold text-xs leading-tight">
                    {props.isFa ? 'کنترل پنل ۹۸ SE' : 'Control Panel'}
                  </div>
                </div>
                <div className="h-[2px] w-full" style={{ background: 'linear-gradient(90deg, #0066CC, #FBBF24, transparent)' }} />
                {hoveredItem && (
                  <div className="space-y-1">
                    <div className="font-bold text-[#000080] text-xs">
                      {props.isFa ? hoveredItem.labelFa : hoveredItem.label}
                    </div>
                    <p className="text-[10.5px] leading-snug text-[#333]">
                      {props.isFa ? hoveredItem.descFa : hoveredItem.desc}
                    </p>
                  </div>
                )}
              </div>
              <div className="pt-2 border-t border-[#E2E8F0] space-y-1 text-[10px]">
                <div className="font-bold text-[#555]">See also:</div>
                <button
                  type="button"
                  onClick={() =>
                    emitOsNotification({
                      title: 'Windows Update (1998)',
                      body: 'Windows 98 Second Edition is up to date.',
                      appName: 'Control Panel',
                      iconKind: 'system',
                    })
                  }
                  className="text-[#0000EE] underline cursor-pointer text-start"
                >
                  Windows Update
                </button>
              </div>
            </aside>
          }
        >
          {/* 12 Bespoke 256-Color SVG Applets */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5">
            {viewMode === 'details' ? (
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr className="bg-[#D4D0C8] border-b border-[#808080] text-start">
                    <th className="p-1.5 font-semibold text-start border-e border-[#808080]">Name</th>
                    <th className="p-1.5 font-semibold text-start">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {WIN9X_ITEMS.map((item) => (
                    <tr
                      key={item.id}
                      onMouseEnter={() => setHoveredItem(item)}
                      onClick={() => { playSnapPop(props.muted); setActive(item.id); }}
                      className="hover:bg-[#000080] hover:text-white cursor-pointer border-b border-[#E5E5E5]"
                    >
                      <td className="p-1.5 flex items-center gap-2 whitespace-nowrap">
                        <Win9xIcon kind={item.id} size={18} />
                        <span>{props.isFa ? item.labelFa : item.label}</span>
                      </td>
                      <td className="p-1.5 opacity-85">{props.isFa ? item.descFa : item.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : viewMode === 'list' || viewMode === 'small' ? (
              <div className={`grid gap-1.5 ${viewMode === 'list' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'}`}>
                {WIN9X_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHoveredItem(item)}
                    onClick={() => { playSnapPop(props.muted); setActive(item.id); }}
                    className="flex items-center gap-2 px-2 py-1 hover:bg-[#000080]/10 cursor-pointer border border-transparent hover:border-dotted hover:border-[#000080] text-start"
                  >
                    <Win9xIcon kind={item.id} size={18} />
                    <span className="text-[10.5px] truncate">{props.isFa ? item.labelFa : item.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {WIN9X_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHoveredItem(item)}
                    onClick={() => {
                      playSnapPop(props.muted);
                      setActive(item.id);
                    }}
                    className="flex flex-col items-center gap-1.5 p-2 hover:bg-[#000080]/10 cursor-pointer border border-transparent hover:border-dotted hover:border-[#000080]"
                  >
                    <Win9xIcon kind={item.id} size={34} />
                    <span className="text-[10.5px] text-center leading-tight">
                      {props.isFa ? item.labelFa : item.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </AdaptiveDrawerLayout>
      ) : (
      <div className="flex-1 min-h-0 flex overflow-hidden m-1 border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white bg-white">
        {/* 12 Bespoke 256-Color SVG Applets */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5">
          {viewMode === 'details' ? (
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#D4D0C8] border-b border-[#808080] text-start">
                  <th className="p-1.5 font-semibold text-start border-e border-[#808080]">Name</th>
                  <th className="p-1.5 font-semibold text-start">Description</th>
                </tr>
              </thead>
              <tbody>
                {WIN9X_ITEMS.map((item) => (
                  <tr
                    key={item.id}
                    onMouseEnter={() => setHoveredItem(item)}
                    onClick={() => { playSnapPop(props.muted); setActive(item.id); }}
                    className="hover:bg-[#000080] hover:text-white cursor-pointer border-b border-[#E5E5E5]"
                  >
                    <td className="p-1.5 flex items-center gap-2 whitespace-nowrap">
                      <Win9xIcon kind={item.id} size={18} />
                      <span>{props.isFa ? item.labelFa : item.label}</span>
                    </td>
                    <td className="p-1.5 opacity-85">{props.isFa ? item.descFa : item.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : viewMode === 'list' || viewMode === 'small' ? (
            <div className={`grid gap-1.5 ${viewMode === 'list' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'}`}>
              {WIN9X_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHoveredItem(item)}
                  onClick={() => { playSnapPop(props.muted); setActive(item.id); }}
                  className="flex items-center gap-2 px-2 py-1 hover:bg-[#000080]/10 cursor-pointer border border-transparent hover:border-dotted hover:border-[#000080] text-start"
                >
                  <Win9xIcon kind={item.id} size={18} />
                  <span className="text-[10.5px] truncate">{props.isFa ? item.labelFa : item.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {WIN9X_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHoveredItem(item)}
                  onClick={() => {
                    playSnapPop(props.muted);
                    setActive(item.id);
                  }}
                  className="flex flex-col items-center gap-1.5 p-2 hover:bg-[#000080]/10 cursor-pointer border border-transparent hover:border-dotted hover:border-[#000080]"
                >
                  <Win9xIcon kind={item.id} size={34} />
                  <span className="text-[10.5px] text-center leading-tight">
                    {props.isFa ? item.labelFa : item.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Sunken Status Bar */}
      <div className="shrink-0 px-2.5 py-1 flex items-center justify-between gap-2 text-[10.5px] bg-[#D4D0C8] border-t border-[#808080]">
        <span className="truncate">
          {hoveredItem
            ? props.isFa
              ? hoveredItem.descFa
              : hoveredItem.desc
            : '12 object(s)'}
        </span>
        <span className="shrink-0 font-mono">12 object(s)</span>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. WINDOWS XP (2001–04 — Luna Category / Classic View + Security Center SP2)
 * ============================================================================ */
type XpAppletId =
  | 'appearance'
  | 'network'
  | 'addremove'
  | 'sounds'
  | 'performance'
  | 'printers'
  | 'users'
  | 'datetime'
  | 'accessibility'
  | 'security'
  | 'mouse'
  | 'system'
  | 'fonts'
  | 'keyboard';

const XP_CATEGORIES: Array<{ id: XpAppletId; icon: WinXpIconKind; label: string; labelFa: string }> = [
  { id: 'appearance', icon: 'appearance', label: 'Appearance and Themes', labelFa: 'ظاهر و تم‌های XP' },
  { id: 'network', icon: 'network', label: 'Network and Internet Connections', labelFa: 'اتصالات شبکه و اینترنت' },
  { id: 'addremove', icon: 'addremove', label: 'Add or Remove Programs', labelFa: 'افزودن یا حذف برنامه‌ها' },
  { id: 'sounds', icon: 'sounds', label: 'Sounds, Speech, and Audio Devices', labelFa: 'صدا و دستگاه‌های صوتی' },
  { id: 'performance', icon: 'performance', label: 'Performance and Maintenance', labelFa: 'کارایی و مدیریت دستگاه‌ها' },
  { id: 'printers', icon: 'printers', label: 'Printers and Other Hardware', labelFa: 'چاپگرها و سخت‌افزار' },
  { id: 'users', icon: 'users', label: 'User Accounts', labelFa: 'حساب‌های کاربری' },
  { id: 'datetime', icon: 'datetime', label: 'Date, Time, Language, and Regional Options', labelFa: 'تاریخ، ساعت و زبان' },
  { id: 'accessibility', icon: 'accessibility', label: 'Accessibility Options', labelFa: 'گزینه‌های دسترسی‌پذیری' },
  { id: 'security', icon: 'security', label: 'Security Center', labelFa: 'مرکز امنیت (SP2)' },
];

const XP_CLASSIC_ICONS: Array<{ id: XpAppletId; icon: WinXpIconKind; label: string; labelFa: string }> = [
  { id: 'security', icon: 'security', label: 'Security Center', labelFa: 'مرکز امنیت' },
  { id: 'addremove', icon: 'addremove', label: 'Add/Remove Programs', labelFa: 'نصب/حذف برنامه' },
  { id: 'appearance', icon: 'appearance', label: 'Display', labelFa: 'صفحه‌نمایش' },
  { id: 'system', icon: 'system', label: 'System / Device Mgr', labelFa: 'سیستم / دستگاه‌ها' },
  { id: 'users', icon: 'users', label: 'User Accounts', labelFa: 'حساب‌های کاربری' },
  { id: 'mouse', icon: 'mouse', label: 'Mouse', labelFa: 'ماوس' },
  { id: 'keyboard', icon: 'keyboard', label: 'Keyboard', labelFa: 'کیبورد' },
  { id: 'sounds', icon: 'sounds', label: 'Sounds & Audio', labelFa: 'صدا' },
  { id: 'network', icon: 'network', label: 'Network Connections', labelFa: 'شبکه' },
  { id: 'fonts', icon: 'fonts', label: 'Fonts', labelFa: 'فونت‌ها' },
  { id: 'datetime', icon: 'datetime', label: 'Date & Time', labelFa: 'تاریخ و ساعت' },
  { id: 'printers', icon: 'printers', label: 'Printers & Faxes', labelFa: 'چاپگرها' },
  { id: 'accessibility', icon: 'accessibility', label: 'Accessibility', labelFa: 'دسترسی‌پذیری' },
];

export const WinXpControlPanel: React.FC<
  Omit<ClassicAppletContext, 'onClose'> & { initialSection?: string }
> = (props) => {
  const [classicView, setClassicView] = useState(false);
  const [active, setActive] = useState<XpAppletId | null>(() => {
    if (props.initialSection === 'security-center') return 'security';
    if (props.initialSection === 'device-manager') return 'system';
    return null;
  });
  const [history, setHistory] = useState<Array<XpAppletId | null>>(() => {
    if (props.initialSection === 'security-center') return [null, 'security'];
    if (props.initialSection === 'device-manager') return [null, 'system'];
    return [null];
  });
  const [histIdx, setHistIdx] = useState<number>(() =>
    props.initialSection === 'security-center' || props.initialSection === 'device-manager' ? 1 : 0,
  );
  const [card1Open, setCard1Open] = useState(true);
  const [card2Open, setCard2Open] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [secState, setSecState] = useState(() => loadXpSecurityState());

  useEffect(() => {
    const onSec = () => setSecState(loadXpSecurityState());
    window.addEventListener(XP_SEC_EVENT, onSec);
    return () => window.removeEventListener(XP_SEC_EVENT, onSec);
  }, []);

  const navigateTo = (target: XpAppletId | null) => {
    const nextHist = [...history.slice(0, histIdx + 1), target];
    setHistory(nextHist);
    setHistIdx(nextHist.length - 1);
    setActive(target);
  };

  useEffect(() => {
    if (props.initialSection === 'security-center') navigateTo('security');
    else if (props.initialSection === 'device-manager') navigateTo('system');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.initialSection]);

  const secStatus = getXpSecurityOverallStatus(secState);
  const ctx: ClassicAppletContext = { ...props, onClose: () => navigateTo(null) };

  const activeLabel = active
    ? XP_CLASSIC_ICONS.find((i) => i.id === active)?.label ??
      XP_CATEGORIES.find((c) => c.id === active)?.label ??
      active
    : null;
  const addressText = activeLabel ? `Control Panel \\ ${activeLabel}` : 'Control Panel';

  const sidebarGradient =
    props.xpVariant === 'Olive Green'
      ? 'linear-gradient(180deg, #B1C482 0%, #869A58 100%)'
      : props.xpVariant === 'Silver'
        ? 'linear-gradient(180deg, #D5D9E3 0%, #A3AAB9 100%)'
        : 'linear-gradient(180deg, #7BA2E7 0%, #6375D6 100%)';
  const cardHeaderBg =
    props.xpVariant === 'Olive Green'
      ? 'linear-gradient(90deg, #FFFFFF 0%, #DBE5BE 100%)'
      : props.xpVariant === 'Silver'
        ? 'linear-gradient(90deg, #FFFFFF 0%, #D9DDE8 100%)'
        : 'linear-gradient(90deg, #FFFFFF 0%, #C6D3F7 100%)';
  const cardBodyBg =
    props.xpVariant === 'Olive Green'
      ? '#F6F6EC'
      : props.xpVariant === 'Silver'
        ? '#F0F1F5'
        : '#D6DFF7';
  const cardTextColor =
    props.xpVariant === 'Olive Green' ? '#4B5B25' : props.xpVariant === 'Silver' ? '#334155' : '#215DC6';

  const q = searchQuery.trim().toLowerCase();
  const filteredCats = q
    ? XP_CATEGORIES.filter((c) => c.label.toLowerCase().includes(q) || c.labelFa.includes(q))
    : XP_CATEGORIES;
  const filteredClassic = q
    ? XP_CLASSIC_ICONS.filter((c) => c.label.toLowerCase().includes(q) || c.labelFa.includes(q))
    : XP_CLASSIC_ICONS;

  const renderActiveApplet = () => {
    if (active === 'security') return <XpSecurityCenterApplet ctx={ctx} />;
    if (active === 'addremove') return <AddRemoveProgramsApplet ctx={ctx} />;
    if (active === 'appearance') return <DisplayAndColorApplet ctx={ctx} />;
    if (active === 'network') return <PowerRegionalInternetApplet ctx={ctx} mode="internet" />;
    if (active === 'sounds') return <SoundsApplet ctx={ctx} />;
    if (active === 'performance' || active === 'system') {
      return (
        <SystemDeviceManagerApplet
          ctx={ctx}
          initialTab={props.initialSection === 'device-manager' ? 'devmgr' : 'general'}
        />
      );
    }
    if (active === 'printers') return <PortsPrinters386Applet ctx={ctx} mode="printers" />;
    if (active === 'users') return <UserAccountsApplet ctx={ctx} />;
    if (active === 'datetime') return <DateTimeApplet ctx={ctx} />;
    if (active === 'accessibility') return <PortsPrinters386Applet ctx={ctx} mode="accessibility" />;
    if (active === 'mouse') return <MouseApplet ctx={ctx} />;
    if (active === 'keyboard') return <KeyboardApplet ctx={ctx} />;
    return <FontsApplet ctx={ctx} />;
  };

  return (
    <div
      dir={props.isFa ? 'rtl' : 'ltr'}
      data-testid="winxp-control-panel"
      className="h-full w-full flex flex-col bg-[#ECE9D8] text-black text-[11px] select-none overflow-hidden"
      style={{ fontFamily: props.isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'Tahoma, Segoe UI, sans-serif' }}
    >
      {/* Authentic Windows XP Explorer Menu Strip */}
      <div
        dir="ltr"
        className="shrink-0 flex items-center justify-between px-2 py-0.5 bg-[#ECE9D8] border-b border-[#ACA899]/70 text-[11px]"
      >
        <div className="flex items-center gap-3">
          {['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map((m) => (
            <span key={m} className="px-1 py-0.5 hover:bg-[#316AC5] hover:text-white cursor-default rounded-[2px]">
              {m}
            </span>
          ))}
        </div>
        <span className="w-5 h-5 rounded-sm bg-white border border-[#94A3B8] flex items-center justify-center">
          <WinXpIcon kind="security" size={14} />
        </span>
      </div>

      {/* Authentic XP Glossy Explorer Toolbar (Round Green Back Orb, Forward, Up, Search, Folders) */}
      <div
        dir="ltr"
        className="shrink-0 flex flex-wrap items-center gap-1.5 px-2 py-1 bg-gradient-to-b from-[#FAF9F3] to-[#E3DFCE] border-b border-[#ACA899]"
      >
        <button
          type="button"
          disabled={histIdx <= 0}
          onClick={() => {
            if (histIdx <= 0) return;
            const ni = histIdx - 1;
            setHistIdx(ni);
            setActive(history[ni]);
          }}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-white/80 border border-transparent hover:border-[#316AC5]/40 disabled:opacity-45 cursor-pointer"
        >
          <span
            className="w-6 h-6 rounded-full flex items-center justify-center text-white shadow-inner border border-[#1E5F15]"
            style={{ background: 'radial-gradient(circle at 35% 30%, #7CE46B 0%, #3EA62E 58%, #216E16 100%)' }}
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9.5 6H2.5M5.5 3L2.5 6l3 3" />
            </svg>
          </span>
          <span className="text-[11px] font-medium">Back</span>
        </button>

        <button
          type="button"
          disabled={histIdx >= history.length - 1}
          onClick={() => {
            if (histIdx >= history.length - 1) return;
            const ni = histIdx + 1;
            setHistIdx(ni);
            setActive(history[ni]);
          }}
          aria-label="Forward"
          className="w-7 h-7 rounded-full flex items-center justify-center text-white border border-[#1E5F15] disabled:opacity-35 cursor-pointer"
          style={{ background: 'radial-gradient(circle at 35% 30%, #7CE46B 0%, #3EA62E 58%, #216E16 100%)' }}
        >
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.5 6h7M6.5 3l3 3-3 3" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => navigateTo(null)}
          title="Up to Control Panel"
          className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-white/80 border border-transparent hover:border-[#316AC5]/40 cursor-pointer"
        >
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="#1E40AF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 11V3M3.5 6.5L7 3l3.5 3.5" />
          </svg>
          <span className="text-[10.5px]">Up</span>
        </button>

        <div className="h-5 w-px bg-[#ACA899] mx-0.5" />

        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
            searchOpen ? 'bg-[#D6E6FB] border-[#316AC5]' : 'border-transparent hover:bg-white/80'
          }`}
        >
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="#003399" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <circle cx="6" cy="6" r="3.8" />
            <path d="M9 9l3.2 3.2" />
          </svg>
          <span className="text-[10.5px]">Search</span>
        </button>

        <button
          type="button"
          onClick={() => setClassicView((v) => !v)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
            classicView ? 'bg-[#D6E6FB] border-[#316AC5]' : 'border-transparent hover:bg-white/80'
          }`}
        >
          <svg width="13" height="13" viewBox="0 0 14 14" fill="#FCD34D" stroke="#9A6B16" strokeWidth="1" aria-hidden="true">
            <path d="M1.5 3.5h4l1.5 1.5h5.5v6.5h-11z" />
          </svg>
          <span className="text-[10.5px]">{classicView ? 'Folders' : 'Classic'}</span>
        </button>
      </div>

      {/* Authentic White XP Address Bar + Glossy Green Go Button */}
      <div
        dir="ltr"
        className="shrink-0 flex items-center gap-1.5 px-2 py-1 bg-[#ECE9D8] border-b border-[#ACA899]"
      >
        <span className="text-[10.5px] text-[#444] shrink-0">Address</span>
        <div className="flex-1 min-w-0 flex items-center gap-1.5 px-2 py-0.5 bg-white border border-[#7F9DB9]">
          <WinXpIcon kind={active ? 'security' : 'appearance'} size={14} className="shrink-0" />
          <span className="truncate text-[11px] font-medium">{addressText}</span>
        </div>
        <button
          type="button"
          onClick={() => setSearchOpen(false)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] text-[10.5px] font-bold text-white border border-[#1E5F15] cursor-pointer hover:brightness-105 shrink-0"
          style={{ background: 'linear-gradient(180deg, #6FD65D 0%, #3EA62E 58%, #267818 100%)' }}
        >
          <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M2 5h6M5.5 2.2L8.3 5 5.5 7.8" />
          </svg>
          <span>Go</span>
        </button>
      </div>

      {searchOpen && !active && (
        <div className="shrink-0 px-3 py-1.5 bg-[#D6DFF7] border-b border-[#7F9DB9] flex items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={props.isFa ? 'جستجو در کنترل پنل XP...' : 'Search XP Control Panel...'}
            className="flex-1 px-2 py-0.5 bg-white border border-[#7F9DB9] text-[11px] select-text outline-none"
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} className="text-[10.5px] text-[#003399] underline cursor-pointer">
              Clear
            </button>
          )}
        </div>
      )}

      {/* Main Content Area: Active Applet OR Luna Sidebar + Category/Classic Canvas */}
      {active ? (
        <div className="flex-1 min-h-0 overflow-hidden p-1.5 bg-[#ECE9D8]">{renderActiveApplet()}</div>
      ) : (
        <AdaptiveDrawerLayout
          era="xp"
          drawerTitle={props.isFa ? 'کنترل پنل' : 'Control Panel'}
          sidebarWidthClass="w-48"
          isFa={props.isFa}
          className="flex-1 min-h-0 overflow-hidden bg-white"
          sidebar={
          <aside
            className="w-full sm:w-48 h-full shrink-0 p-2.5 space-y-2.5 overflow-y-auto"
            style={{ background: sidebarGradient }}
          >
            {/* Task Card 1 */}
            <div className="rounded-t-[5px] overflow-hidden shadow-sm border border-white/60">
              <button
                type="button"
                onClick={() => setCard1Open((v) => !v)}
                className="w-full px-2.5 py-1.5 flex items-center justify-between cursor-pointer"
                style={{ background: cardHeaderBg, color: cardTextColor }}
              >
                <span className="font-bold text-[11px]">
                  {props.isFa ? 'کنترل پنل' : 'Control Panel'}
                </span>
                <span className="w-4 h-4 rounded-full bg-white border border-[#94A3B8] flex items-center justify-center text-[9px] font-bold">
                  {card1Open ? '˄' : '˅'}
                </span>
              </button>
              {card1Open && (
                <div className="px-2.5 py-2 space-y-1.5 text-[10.5px]" style={{ background: cardBodyBg, color: cardTextColor }}>
                  <button
                    type="button"
                    onClick={() => setClassicView((v) => !v)}
                    className="block text-start hover:underline cursor-pointer font-semibold"
                  >
                    {classicView
                      ? props.isFa
                        ? 'نمای دسته‌بندی (Category View)'
                        : 'Switch to Category View'
                      : props.isFa
                        ? 'نمای کلاسیک (Classic View)'
                        : 'Switch to Classic View'}
                  </button>
                </div>
              )}
            </div>

            {/* Task Card 2 */}
            <div className="rounded-t-[5px] overflow-hidden shadow-sm border border-white/60">
              <button
                type="button"
                onClick={() => setCard2Open((v) => !v)}
                className="w-full px-2.5 py-1.5 flex items-center justify-between cursor-pointer"
                style={{ background: cardHeaderBg, color: cardTextColor }}
              >
                <span className="font-bold text-[11px]">
                  {props.isFa ? 'همچنین ببینید' : 'See Also'}
                </span>
                <span className="w-4 h-4 rounded-full bg-white border border-[#94A3B8] flex items-center justify-center text-[9px] font-bold">
                  {card2Open ? '˄' : '˅'}
                </span>
              </button>
              {card2Open && (
                <div className="px-2.5 py-2 space-y-1.5 text-[10.5px]" style={{ background: cardBodyBg, color: cardTextColor }}>
                  <button
                    type="button"
                    onClick={() => navigateTo('security')}
                    className="block text-start hover:underline cursor-pointer font-semibold"
                  >
                    {props.isFa ? 'مرکز امنیت ویندوز (SP2)' : 'Windows Security Center'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('system')}
                    className="block text-start hover:underline cursor-pointer"
                  >
                    {props.isFa ? 'مشخصات سیستم / Device Mgr' : 'System Properties'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      emitOsNotification({
                        title: 'Windows Update (XP SP3)',
                        body: 'Your museum Windows XP installation is up to date.',
                        appName: 'Control Panel',
                        iconKind: 'system',
                      })
                    }
                    className="block text-start hover:underline cursor-pointer"
                  >
                    Windows Update
                  </button>
                </div>
              )}
            </div>
          </aside>
          }
        >

          {/* Main White XP Canvas */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-white">
            {!classicView ? (
              <div className="space-y-3">
                <h2 className="text-base font-bold text-[#215DC6]">
                  {props.isFa ? 'یک دسته‌بندی انتخاب کنید' : 'Pick a category'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {filteredCats.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        playSnapPop(props.muted);
                        navigateTo(cat.id);
                      }}
                      className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#EFF5FF] border border-transparent hover:border-[#BFD4F5] cursor-pointer text-start transition-colors"
                    >
                      <WinXpIcon
                        kind={cat.icon}
                        size={38}
                        securityStatus={cat.id === 'security' ? secStatus : undefined}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#215DC6] leading-snug">
                          {props.isFa ? cat.labelFa : cat.label}
                        </div>
                        {cat.id === 'security' && (
                          <span
                            className={`inline-block mt-1 px-1.5 py-0.2 rounded-sm text-[9.5px] font-bold text-white ${
                              secStatus === 'ok'
                                ? 'bg-[#3A9A2F]'
                                : secStatus === 'warn'
                                  ? 'bg-[#C99700]'
                                  : 'bg-[#CC2929]'
                            }`}
                          >
                            {secStatus === 'ok'
                              ? props.isFa
                                ? 'محافظت‌شده'
                                : 'Protected'
                              : secStatus === 'warn'
                                ? props.isFa
                                  ? 'بررسی تنظیمات'
                                  : 'Check Settings'
                                : props.isFa
                                  ? 'در معرض خطر!'
                                  : 'At Risk!'}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filteredClassic.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playSnapPop(props.muted);
                      navigateTo(item.id);
                    }}
                    className="flex flex-col items-center gap-1.5 p-2 rounded hover:bg-[#D6E6FB] cursor-pointer"
                  >
                    <WinXpIcon
                      kind={item.icon}
                      size={36}
                      securityStatus={item.id === 'security' ? secStatus : undefined}
                    />
                    <span className="text-[10.5px] text-center leading-tight">
                      {props.isFa ? item.labelFa : item.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </AdaptiveDrawerLayout>
      )}
    </div>
  );
};

export const ClassicControlPanelRouter: React.FC<ClassicControlPanelRouterProps> = (props) => {
  if (props.era === '1.0') return <Win1ControlPanel {...props} />;
  if (props.era === '3.1') return <Win31ControlPanel {...props} />;
  if (props.era === '95') return <Win9xControlPanel {...props} />;
  return <WinXpControlPanel {...props} />;
};
