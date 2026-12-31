/**
 * Phase 5A-2: Full Interactive Applets for Windows 3.1, Windows 95 / 98 SE, and Windows XP Control Panels.
 * Zero dead buttons, zero generic emoji icons, 100% client-side, bilingual (FA | EN).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  playDialUpBurst,
  playHardwarePlugChime,
  playPcSpeakerBell,
  playSnapPop,
} from '../../browser/retroBrowserAudio';
import { useRealismStore, type ScreensaverMode } from '../../components/realismStore';
import { ERA_AVATARS, EraAvatarSvg, saveUserProfile, useUserProfile } from '../../data/eraAvatars';
import {
  bumpDriverPatch,
  resolveEraHardwareProfile,
  type DeviceCategoryId,
  type DeviceNodeItem,
} from '../../data/eraHardwareRegistry';
import { useWindowManager } from '../../kernel/windowManager';
import { emitOsNotification } from '../../system/EraNotificationToast';
import { WinXpIcon } from './ClassicControlIcons';

export interface ClassicAppletContext {
  era: '1.0' | '3.1' | '95' | 'xp';
  win9xEdition: '95' | '98';
  onChangeWin9xEdition: (ed: '95' | '98') => void;
  xpVariant: string;
  onChangeXpVariant: (v: string) => void;
  isFa: boolean;
  setLang: (lang: 'fa' | 'en') => void;
  muted: boolean;
  setMuted: (m: boolean) => void;
  soundVolume: number;
  setSoundVolume: (v: number) => void;
  crtEnabled: boolean;
  setCrtEnabled: (on: boolean) => void;
  bezelEnabled: boolean;
  setBezelEnabled: (on: boolean) => void;
  onTriggerDegauss: () => void;
  nightLight: boolean;
  setNightLight: (on: boolean) => void;
  pointerTrails: boolean;
  setPointerTrails: (on: boolean) => void;
  ctrlSonar: boolean;
  setCtrlSonar: (on: boolean) => void;
  authenticBoot: boolean;
  setAuthenticBoot: (on: boolean) => void;
  hwAcoustics: boolean;
  setHwAcoustics: (on: boolean) => void;
  onClose: () => void;
}

export interface XpSecurityState {
  firewall: 'on' | 'off';
  updates: 'on' | 'notify' | 'off';
  antivirus: 'on' | 'off';
}

export const XP_SEC_KEY = 'win_sim_xp_sec_v1';
export const XP_SEC_EVENT = 'wes:xp-security-updated';

export function loadXpSecurityState(): XpSecurityState {
  try {
    const raw = localStorage.getItem(XP_SEC_KEY);
    if (!raw) return { firewall: 'on', updates: 'on', antivirus: 'on' };
    const p = JSON.parse(raw) as Partial<XpSecurityState>;
    return {
      firewall: p.firewall === 'off' ? 'off' : 'on',
      updates: p.updates === 'off' || p.updates === 'notify' ? p.updates : 'on',
      antivirus: p.antivirus === 'off' ? 'off' : 'on',
    };
  } catch {
    return { firewall: 'on', updates: 'on', antivirus: 'on' };
  }
}

export function getXpSecurityOverallStatus(s: XpSecurityState): 'ok' | 'warn' | 'alert' {
  if (s.firewall === 'off' || s.antivirus === 'off') return 'alert';
  if (s.updates !== 'on') return 'warn';
  return 'ok';
}

function getBtnClass(era: ClassicAppletContext['era'], primary = false): string {
  if (era === 'xp') {
    return primary
      ? 'px-3.5 py-1 rounded-[3px] bg-gradient-to-b from-[#FFFFFF] via-[#F5F4EA] to-[#E3DFCE] border border-[#003C74] shadow-[inset_0_0_0_1px_#6DA0E8] text-black text-[11px] font-semibold hover:brightness-95 cursor-pointer'
      : 'px-3 py-1 rounded-[3px] bg-gradient-to-b from-[#FFFFFF] via-[#F5F4EA] to-[#E3DFCE] border border-[#003C74] text-black text-[11px] hover:bg-[#E1F0FF] cursor-pointer';
  }
  return primary
    ? 'px-3 py-1 bg-[#C0C0C0] text-black text-[11px] font-bold border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#000000] border-b-[#000000] shadow-[inset_-1px_-1px_0_#808080] cursor-pointer active:translate-y-[1px]'
    : 'px-3 py-1 bg-[#C0C0C0] text-black text-[11px] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer active:translate-y-[1px]';
}

const AppletShell: React.FC<{
  ctx: ClassicAppletContext;
  title: string;
  children: React.ReactNode;
  onApply?: () => void;
  hideApply?: boolean;
}> = ({ ctx, title, children, onApply, hideApply }) => {
  const isXP = ctx.era === 'xp';
  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      className={`flex flex-col h-full min-h-0 overflow-hidden ${
        isXP
          ? 'bg-[#ECE9D8] text-black border border-[#0054E3] rounded-t-md'
          : 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
      }`}
    >
      {/* Titlebar */}
      <div
        className="shrink-0 px-2.5 py-1 flex items-center justify-between text-white text-[11px] font-bold"
        style={{
          background: isXP
            ? 'linear-gradient(180deg, #0A6CFF 0%, #0054E3 60%, #003CB5 100%)'
            : ctx.era === '95' && ctx.win9xEdition === '98'
              ? 'linear-gradient(90deg, #000080, #1084D0)'
              : '#000080',
        }}
      >
        <span className="truncate">{title}</span>
        <button
          type="button"
          onClick={ctx.onClose}
          aria-label="Close applet"
          className={
            isXP
              ? 'w-5 h-5 rounded-[3px] bg-[#D94A2A] hover:bg-[#F06D52] border border-white/80 text-white text-[11px] leading-none cursor-pointer'
              : 'w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[10px] leading-none cursor-pointer font-bold'
          }
        >
          ×
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 text-[11px]">{children}</div>

      {/* Footer OK / Cancel / Apply */}
      <div className="shrink-0 px-3 py-2 border-t border-[#808080]/40 flex items-center justify-between gap-2">
        <button type="button" onClick={ctx.onClose} className={getBtnClass(ctx.era)}>
          {ctx.isFa ? 'بازگشت به کنترل پنل' : '← Back'}
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onApply?.();
              ctx.onClose();
            }}
            className={getBtnClass(ctx.era, true)}
          >
            {ctx.isFa ? 'تأیید' : 'OK'}
          </button>
          <button type="button" onClick={ctx.onClose} className={getBtnClass(ctx.era)}>
            {ctx.isFa ? 'انصراف' : 'Cancel'}
          </button>
          {!hideApply && onApply && (
            <button type="button" onClick={onApply} className={getBtnClass(ctx.era)}>
              {ctx.isFa ? 'اعمال' : 'Apply'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* 1. Mouse Applet (Jack-in-the-Box 9x, Yellow Folder XP, TEST Box 3.1) */
export const MouseApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const [dblSpeed, setDblSpeed] = useState(55);
  const [boxOpen, setBoxOpen] = useState(false);
  const [scheme, setScheme] = useState('Windows Standard');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleDblClickTest = () => {
    setBoxOpen((v) => !v);
    playSnapPop(ctx.muted);
    setFeedback(
      ctx.isFa ? 'دابل‌کلیک با موفقیت تشخیص داده شد!' : 'Double-click detected successfully!',
    );
    window.setTimeout(() => setFeedback(null), 1600);
  };

  return (
    <AppletShell
      ctx={ctx}
      title={ctx.isFa ? 'تنظیمات ماوس (Mouse Properties)' : 'Mouse Properties'}
      onApply={() =>
        emitOsNotification({
          title: ctx.isFa ? 'تنظیمات ماوس ذخیره شد' : 'Mouse Properties Saved',
          body: `${scheme} · Pointer Trails: ${ctx.pointerTrails ? 'ON' : 'OFF'}`,
          appName: 'Control Panel',
          iconKind: 'system',
        })
      }
    >
      <div className="space-y-3">
        <fieldset className="border border-[#808080] p-2.5 space-y-2">
          <legend className="px-1 font-bold">
            {ctx.isFa ? 'سرعت دابل‌کلیک (Double-click speed)' : 'Double-click speed'}
          </legend>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[160px] space-y-1">
              <div className="flex justify-between text-[10px]">
                <span>{ctx.isFa ? 'آهسته' : 'Slow'}</span>
                <span>{dblSpeed}%</span>
                <span>{ctx.isFa ? 'سریع' : 'Fast'}</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={dblSpeed}
                onChange={(e) => setDblSpeed(Number(e.target.value))}
                className="w-full accent-[#000080]"
              />
            </div>

            <button
              type="button"
              onDoubleClick={handleDblClickTest}
              onClick={() => {
                if (ctx.era === '3.1') setFeedback(ctx.isFa ? 'دوبار کلیک کنید!' : 'Double-click!');
              }}
              title={ctx.isFa ? 'اینجا دابل‌کلیک کنید' : 'Double-click here to test'}
              className={`w-24 h-20 flex flex-col items-center justify-center gap-1 cursor-pointer select-none ${
                ctx.era === '3.1' && boxOpen
                  ? 'bg-[#000080] text-white border-2 border-black'
                  : 'bg-white border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white'
              }`}
            >
              {ctx.era === '95' ? (
                <svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">
                  {/* Classic Win 95/98 Jack-in-the-Box */}
                  <rect x="11" y="24" width="26" height="19" fill="#C0392B" stroke="#000" strokeWidth="1.5" />
                  <rect x="14" y="27" width="20" height="13" fill="#F1C40F" stroke="#000" strokeWidth="1" />
                  <line x1="24" y1="24" x2="24" y2={boxOpen ? '12' : '24'} stroke="#475569" strokeWidth="3" strokeDasharray="3 2" />
                  {boxOpen ? (
                    <g>
                      <polygon points="11,24 6,16 14,19" fill="#E74C3C" stroke="#000" strokeWidth="1" />
                      <circle cx="24" cy="11" r="6" fill="#FDE68A" stroke="#000" strokeWidth="1.2" />
                      <polygon points="19,7 24,1 29,7" fill="#2563EB" stroke="#000" strokeWidth="1" />
                      <circle cx="22" cy="11" r="1" fill="#000" />
                      <circle cx="26" cy="11" r="1" fill="#000" />
                      <path d="M21.5 14 Q24 16 26.5 14" stroke="#B91C1C" strokeWidth="1.2" fill="none" />
                    </g>
                  ) : (
                    <rect x="9" y="21" width="30" height="4" fill="#E74C3C" stroke="#000" strokeWidth="1.2" />
                  )}
                </svg>
              ) : ctx.era === 'xp' ? (
                <svg width="46" height="42" viewBox="0 0 48 42" aria-hidden="true">
                  {/* Classic XP Yellow Folder */}
                  <path d="M5 10 H18 L22 14 H43 V35 H5 Z" fill="#E5B94C" stroke="#9A6B16" strokeWidth="1.4" />
                  {boxOpen ? (
                    <>
                      <rect x="9" y="13" width="30" height="16" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
                      <path d="M3 20 H41 L44 35 H5 Z" fill="#FCD34D" stroke="#9A6B16" strokeWidth="1.4" />
                    </>
                  ) : (
                    <path d="M5 14 H43 V35 H5 Z" fill="#FCD34D" stroke="#9A6B16" strokeWidth="1.4" />
                  )}
                </svg>
              ) : (
                <span className="font-mono font-bold text-xs">
                  {boxOpen ? 'OPEN!' : 'TEST'}
                </span>
              )}
              <span className="text-[9px] opacity-75">
                {ctx.isFa ? 'دابل‌کلیک' : 'Double-click'}
              </span>
            </button>
          </div>
          {feedback && <div className="text-[10.5px] font-bold text-[#006600]">{feedback}</div>}
        </fieldset>

        <fieldset className="border border-[#808080] p-2.5 space-y-2">
          <legend className="px-1 font-bold">
            {ctx.isFa ? 'ردپای اشاره‌گر و طرح‌ها' : 'Visibility & Schemes'}
          </legend>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={ctx.pointerTrails}
              onChange={(e) => ctx.setPointerTrails(e.target.checked)}
            />
            <span>{ctx.isFa ? 'نمایش ردپای اشاره‌گر ماوس (Pointer Trails)' : 'Display pointer trails'}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={ctx.ctrlSonar}
              onChange={(e) => ctx.setCtrlSonar(e.target.checked)}
            />
            <span>
              {ctx.isFa
                ? 'نمایش موقعیت اشاره‌گر هنگام فشردن CTRL'
                : 'Show location of pointer when I press the CTRL key'}
            </span>
          </label>
          <div className="flex items-center gap-2 pt-1">
            <span className="shrink-0">{ctx.isFa ? 'طرح اشاره‌گر:' : 'Scheme:'}</span>
            <select
              value={scheme}
              onChange={(e) => setScheme(e.target.value)}
              className="flex-1 bg-white border border-[#808080] px-1.5 py-0.5 text-[11px]"
            >
              <option>Windows Standard</option>
              <option>Windows Inverted</option>
              <option>3D-Bronze</option>
            </select>
          </div>
        </fieldset>
      </div>
    </AppletShell>
  );
};

/* 2. Add/Remove Programs Applet (Win 95/98 & Win XP) */
interface ArpItem {
  id: string;
  name: string;
  sizeMb: number;
  used: string;
}

const ARP_DEFAULTS_9X: ArpItem[] = [
  { id: 'plus98', name: 'Microsoft Plus! 98', sizeMb: 42.6, used: 'Frequently' },
  { id: 'winamp2', name: 'Winamp 2.05', sizeMb: 1.8, used: 'Daily' },
  { id: 'netscape4', name: 'Netscape Navigator 4.5', sizeMb: 19.4, used: 'Occasionally' },
  { id: 'mirc55', name: 'mIRC 5.5', sizeMb: 2.1, used: 'Frequently' },
  { id: 'qt3', name: 'QuickTime 3.0', sizeMb: 14.2, used: 'Rarely' },
  { id: 'voodoo2', name: '3dfx Voodoo2 Reference Drivers', sizeMb: 8.7, used: 'Always' },
];

const ARP_DEFAULTS_XP: ArpItem[] = [
  { id: 'winamp291', name: 'Winamp 2.91', sizeMb: 4.9, used: 'Daily' },
  { id: 'kazaa', name: 'Kazaa Lite K++ 2.4.3', sizeMb: 11.8, used: 'Rarely' },
  { id: 'msn62', name: 'MSN Messenger 6.2', sizeMb: 15.2, used: 'Frequently' },
  { id: 'java142', name: 'Java 2 Runtime Environment 1.4.2', sizeMb: 68.4, used: 'Occasionally' },
  { id: 'flash7', name: 'Macromedia Flash Player 7', sizeMb: 2.4, used: 'Frequently' },
  { id: 'plusxp', name: 'Microsoft Plus! for Windows XP', sizeMb: 112.0, used: 'Occasionally' },
  { id: 'roverpack', name: 'Rover Search Companion Pack', sizeMb: 6.3, used: 'Daily' },
];

export const AddRemoveProgramsApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const isXP = ctx.era === 'xp';
  const storageKey = isXP ? 'win_sim_arp_xp_v1' : 'win_sim_arp_9x_v1';
  const defaults = isXP ? ARP_DEFAULTS_XP : ARP_DEFAULTS_9X;

  const [items, setItems] = useState<ArpItem[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return defaults;
      const ids = JSON.parse(raw) as string[];
      if (!Array.isArray(ids)) return defaults;
      return defaults.filter((d) => !ids.includes(d.id));
    } catch {
      return defaults;
    }
  });
  const [selectedId, setSelectedId] = useState<string>(items[0]?.id ?? '');
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const freedMb = useMemo(() => {
    const remaining = new Set(items.map((x) => x.id));
    return defaults
      .filter((d) => !remaining.has(d.id))
      .reduce((acc, d) => acc + d.sizeMb, 0);
  }, [items, defaults]);

  const persistRemoved = (nextItems: ArpItem[]) => {
    const remIds = new Set(nextItems.map((x) => x.id));
    const removed = defaults.filter((d) => !remIds.has(d.id)).map((d) => d.id);
    try {
      localStorage.setItem(storageKey, JSON.stringify(removed));
    } catch {
      /* ignore */
    }
  };

  const handleUninstall = (target: ArpItem) => {
    if (removingId) return;
    setRemovingId(target.id);
    setProgress(12);
    [34, 62, 86, 100].forEach((p, i) => {
      window.setTimeout(() => {
        setProgress(p);
        if (p === 100) {
          const next = items.filter((x) => x.id !== target.id);
          setItems(next);
          persistRemoved(next);
          setSelectedId(next[0]?.id ?? '');
          setRemovingId(null);
          setProgress(0);
          playHardwarePlugChime(ctx.muted);
          emitOsNotification({
            title: ctx.isFa ? 'برنامه حذف شد' : 'Program Removed',
            body: `${target.name} (${target.sizeMb.toFixed(1)} MB freed)`,
            appName: isXP ? 'Add or Remove Programs' : 'Add/Remove Programs',
            iconKind: 'system',
          });
        }
      }, (i + 1) * 260);
    });
  };

  const handleRestore = () => {
    setItems(defaults);
    setSelectedId(defaults[0]?.id ?? '');
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
  };

  return (
    <AppletShell
      ctx={ctx}
      title={
        isXP
          ? ctx.isFa
            ? 'افزودن یا حذف برنامه‌ها (Add or Remove Programs)'
            : 'Add or Remove Programs'
          : ctx.isFa
            ? 'نصب و حذف برنامه‌ها (Add/Remove Programs)'
            : 'Add/Remove Programs Properties'
      }
      hideApply
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {ctx.isFa
              ? `تعداد برنامه‌های نصب‌شده: ${items.length} | فضای آزادشده: ${freedMb.toFixed(1)} MB`
              : `Installed: ${items.length} program(s) | Freed: ${freedMb.toFixed(1)} MB`}
          </span>
          <button type="button" onClick={handleRestore} className={getBtnClass(ctx.era)}>
            {ctx.isFa ? 'بازگردانی همه' : 'Restore Defaults'}
          </button>
        </div>

        {removingId && (
          <div className="p-2 bg-white border border-[#808080] space-y-1">
            <div className="font-bold">
              {ctx.isFa ? 'در حال حذف برنامه...' : 'Uninstalling selected program...'} {progress}%
            </div>
            <div className="h-3 bg-[#E0E0E0] border border-[#808080]">
              <div className="h-full bg-[#000080] transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="border border-[#808080] bg-white max-h-[210px] overflow-y-auto divide-y divide-[#D4D0C8]">
          {items.length === 0 ? (
            <div className="p-6 text-center text-[#666]">
              {ctx.isFa ? 'تمام برنامه‌ها حذف شده‌اند.' : 'All sample programs uninstalled.'}
            </div>
          ) : (
            items.map((item) => {
              const active = item.id === selectedId;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`p-2 cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? isXP
                        ? 'bg-[#D6E6FB] text-black'
                        : 'bg-[#000080] text-white'
                      : 'hover:bg-[#F1F5F9]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">{item.name}</div>
                    <div className={`text-[10px] ${active && !isXP ? 'text-white/85' : 'text-[#555]'}`}>
                      {ctx.isFa ? 'اندازه:' : 'Size:'} {item.sizeMb.toFixed(1)} MB · {ctx.isFa ? 'مصرف:' : 'Used:'} {item.used}
                    </div>
                  </div>
                  {active && (
                    <button
                      type="button"
                      disabled={removingId !== null}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUninstall(item);
                      }}
                      className={getBtnClass(ctx.era)}
                    >
                      {isXP
                        ? ctx.isFa
                          ? 'تغییر/حذف'
                          : 'Change/Remove'
                        : ctx.isFa
                          ? 'حذف...'
                          : 'Add/Remove...'}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </AppletShell>
  );
};

/* 3. Windows Security Center (XP SP2 — STRICTLY EXCLUSIVE TO WINDOWS XP!) */
export const XpSecurityCenterApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const [sec, setSec] = useState<XpSecurityState>(() => loadXpSecurityState());
  const [openPillar, setOpenPillar] = useState<'firewall' | 'updates' | 'antivirus'>('firewall');
  const [alertNote, setAlertNote] = useState<string | null>(null);

  const overall = getXpSecurityOverallStatus(sec);

  const updateSec = (next: XpSecurityState, alertTitleEn?: string, alertBodyEn?: string, alertBodyFa?: string) => {
    setSec(next);
    try {
      localStorage.setItem(XP_SEC_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(XP_SEC_EVENT, { detail: next }));
    } catch {
      /* ignore */
    }
    if (alertTitleEn && alertBodyEn && alertBodyFa) {
      emitOsNotification({
        title: ctx.isFa ? 'هشدار امنیتی ویندوز' : 'Windows Security Alerts',
        body: ctx.isFa ? alertBodyFa : alertBodyEn,
        appName: 'Windows Security Center',
        iconKind: 'system',
      });
    } else {
      playHardwarePlugChime(ctx.muted);
    }
  };

  const renderBadge = (kind: 'on' | 'warn' | 'off', labelOn: string, labelWarn: string, labelOff: string) => (
    <span
      className={`px-2 py-0.5 rounded-sm text-[10px] font-bold text-white shrink-0 ${
        kind === 'on' ? 'bg-[#3A9A2F]' : kind === 'warn' ? 'bg-[#C99700]' : 'bg-[#CC2929]'
      }`}
    >
      {kind === 'on' ? labelOn : kind === 'warn' ? labelWarn : labelOff}
    </span>
  );

  return (
    <AppletShell
      ctx={ctx}
      title={ctx.isFa ? 'مرکز امنیت ویندوز (Windows Security Center)' : 'Windows Security Center (XP SP2)'}
      hideApply
    >
      <div className="flex flex-col sm:flex-row gap-3 min-h-[260px]">
        {/* Authentic XP SP2 Pale Blue Resources Sidebar */}
        <aside className="sm:w-44 shrink-0 rounded-md bg-[#D6E2F5] border border-[#8DA9D8] p-2.5 space-y-2.5">
          <div className="font-bold text-[#003399] border-b border-[#8DA9D8] pb-1">
            {ctx.isFa ? 'منابع (Resources)' : 'Resources'}
          </div>
          <div className="space-y-1.5 text-[10.5px] text-[#003399]">
            <button
              type="button"
              onClick={() => {
                setAlertNote(
                  ctx.isFa
                    ? 'تمام به‌روزرسانی‌های شبیه‌سازی‌شده XP SP2 نصب هستند.'
                    : 'Windows Update check complete: XP SP2 museum definitions up to date.',
                );
                playHardwarePlugChime(ctx.muted);
              }}
              className="block text-start hover:underline cursor-pointer"
            >
              {ctx.isFa ? 'بررسی آخرین به‌روزرسانی‌ها' : 'Check for the latest updates'}
            </button>
            <button
              type="button"
              onClick={() => {
                emitOsNotification({
                  title: ctx.isFa ? 'تنظیمات اعلان امنیتی' : 'Security Center Alerts',
                  body: ctx.isFa
                    ? 'هشدارهای بالن زرد XP برای تغییرات Firewall و آنتی‌ویروس فعال است.'
                    : 'XP yellow tray balloon alerts are enabled for Firewall and Virus Protection.',
                  appName: 'Windows Security Center',
                  iconKind: 'system',
                });
              }}
              className="block text-start hover:underline cursor-pointer"
            >
              {ctx.isFa
                ? 'تغییر نحوه نمایش هشدارها'
                : 'Change the way Security Center alerts me'}
            </button>
          </div>
          {alertNote && (
            <div className="p-1.5 bg-[#FFFFE1] border border-[#999] text-[10px] text-black rounded-sm">
              {alertNote}
            </div>
          )}
        </aside>

        {/* Main XP SP2 Security Pillars */}
        <div className="flex-1 space-y-2.5">
          <div className="flex items-center gap-2.5 pb-2 border-b border-[#B8C6DC]">
            <WinXpIcon kind="security" size={38} securityStatus={overall} />
            <div>
              <div className="text-sm font-bold text-[#003399]">
                {ctx.isFa ? 'مرکز امنیت ویندوز (XP SP2)' : 'Windows Security Center'}
              </div>
              <div
                className={`text-[10.5px] font-bold ${
                  overall === 'ok'
                    ? 'text-[#2B7A23]'
                    : overall === 'warn'
                      ? 'text-[#9A6B00]'
                      : 'text-[#B91C1C]'
                }`}
              >
                {overall === 'ok'
                  ? ctx.isFa
                    ? 'رایانه شما محافظت‌شده است.'
                    : 'All three security essentials are ON.'
                  : overall === 'warn'
                    ? ctx.isFa
                      ? 'تنظیمات به‌روزرسانی نیاز به بررسی دارند.'
                      : 'Check your Automatic Updates settings.'
                    : ctx.isFa
                      ? 'هشدار: ممکن است رایانه شما در خطر باشد!'
                      : 'Alert: Your computer might be at risk!'}
              </div>
            </div>
          </div>

          {/* Pillar 1: Windows Firewall */}
          <div className="rounded border border-[#8DA9D8] bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenPillar('firewall')}
              className="w-full px-2.5 py-2 flex items-center justify-between gap-2 bg-[#EEF3FB] hover:bg-[#E1ECFC] cursor-pointer text-start"
            >
              <span className="font-bold text-[#003399]">
                {ctx.isFa ? 'دیوار آتش ویندوز (Windows Firewall)' : 'Firewall (Windows Firewall)'}
              </span>
              {renderBadge(
                sec.firewall === 'on' ? 'on' : 'off',
                'ON',
                'CHECK',
                'OFF',
              )}
            </button>
            {openPillar === 'firewall' && (
              <div className="p-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#D6E2F5]">
                <span className="text-[10.5px]">
                  {sec.firewall === 'on'
                    ? ctx.isFa
                      ? 'فایروال XP مانع دسترسی غیرمجاز به سیستم می‌شود.'
                      : 'Windows Firewall is helping protect your PC from hackers.'
                    : ctx.isFa
                      ? 'فایروال خاموش است! سیستم در معرض خطر است.'
                      : 'Your computer might be at risk — Windows Firewall is turned off!'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = sec.firewall === 'on' ? 'off' : 'on';
                    updateSec(
                      { ...sec, firewall: nextVal },
                      nextVal === 'off' ? 'Alert' : undefined,
                      'Your computer might be at risk — Windows Firewall is turned off!',
                      'ممکن است رایانه شما در خطر باشد — Windows Firewall خاموش است!',
                    );
                  }}
                  className={getBtnClass('xp')}
                >
                  {sec.firewall === 'on'
                    ? ctx.isFa
                      ? 'خاموش کردن فایروال'
                      : 'Turn Off Firewall'
                    : ctx.isFa
                      ? 'روشن کردن فایروال'
                      : 'Turn On Firewall'}
                </button>
              </div>
            )}
          </div>

          {/* Pillar 2: Automatic Updates */}
          <div className="rounded border border-[#8DA9D8] bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenPillar('updates')}
              className="w-full px-2.5 py-2 flex items-center justify-between gap-2 bg-[#EEF3FB] hover:bg-[#E1ECFC] cursor-pointer text-start"
            >
              <span className="font-bold text-[#003399]">
                {ctx.isFa ? 'به‌روزرسانی خودکار (Automatic Updates)' : 'Automatic Updates'}
              </span>
              {renderBadge(
                sec.updates === 'on' ? 'on' : sec.updates === 'notify' ? 'warn' : 'off',
                'ON',
                'CHECK SETTINGS',
                'OFF',
              )}
            </button>
            {openPillar === 'updates' && (
              <div className="p-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#D6E2F5]">
                <span className="text-[10.5px]">
                  {sec.updates === 'on'
                    ? ctx.isFa
                      ? 'نصب روزانه ساعت ۳:۰۰ صبح فعال است.'
                      : 'Automatic (Daily at 3:00 AM).'
                    : sec.updates === 'notify'
                      ? ctx.isFa
                        ? 'فقط اطلاع‌رسانی بدون دانلود خودکار.'
                        : 'Notify only before downloading.'
                      : ctx.isFa
                        ? 'به‌روزرسانی خودکار غیرفعال است.'
                        : 'Automatic Updates are turned off.'}
                </span>
                <div className="flex gap-1">
                  {(['on', 'notify', 'off'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateSec({ ...sec, updates: mode })}
                      className={`${getBtnClass('xp', sec.updates === mode)} uppercase`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Pillar 3: Virus Protection */}
          <div className="rounded border border-[#8DA9D8] bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenPillar('antivirus')}
              className="w-full px-2.5 py-2 flex items-center justify-between gap-2 bg-[#EEF3FB] hover:bg-[#E1ECFC] cursor-pointer text-start"
            >
              <span className="font-bold text-[#003399]">
                {ctx.isFa ? 'محافظت ضدویروس (Virus Protection)' : 'Virus Protection'}
              </span>
              {renderBadge(
                sec.antivirus === 'on' ? 'on' : 'off',
                'ON',
                'CHECK',
                'NOT FOUND',
              )}
            </button>
            {openPillar === 'antivirus' && (
              <div className="p-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#D6E2F5]">
                <span className="text-[10.5px]">
                  {sec.antivirus === 'on'
                    ? ctx.isFa
                      ? 'تحت نظارت: Museum AV 2004 (به‌روز).'
                      : 'Monitored: Museum AV 2004 — Up to Date.'
                    : ctx.isFa
                      ? 'هیچ آنتی‌ویروس فعالی شناسایی نشد!'
                      : 'Your computer might be at risk — No active antivirus found!'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = sec.antivirus === 'on' ? 'off' : 'on';
                    updateSec(
                      { ...sec, antivirus: nextVal },
                      nextVal === 'off' ? 'Alert' : undefined,
                      'Your computer might be at risk — Antivirus protection is turned off!',
                      'ممکن است رایانه شما در خطر باشد — محافظت ضدویروس خاموش است!',
                    );
                  }}
                  className={getBtnClass('xp')}
                >
                  {sec.antivirus === 'on'
                    ? ctx.isFa
                      ? 'غیرفعال‌سازی'
                      : 'Disable AV'
                    : ctx.isFa
                      ? 'فعال‌سازی مجدد'
                      : 'Enable AV'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppletShell>
  );
};

/* 4. Display & Color Applet (Win 3.1 Hot Dog Stand + Win 95/98/XP Live CRT & Luna) */
const WIN31_SCHEMES = [
  { id: 'default', label: 'Windows Default', bg: '#008080', bar: '#000080', barText: '#FFFFFF', body: '#FFFFFF', bodyText: '#000000', frame: '#C0C0C0' },
  { id: 'hotdog', label: 'Hot Dog Stand', bg: '#FFFF00', bar: '#000000', barText: '#FFFFFF', body: '#FF0000', bodyText: '#FFFFFF', frame: '#FFFF00' },
  { id: 'plasma', label: 'Plasma Power Saver', bg: '#800080', bar: '#FF00FF', barText: '#000000', body: '#000080', bodyText: '#FFFFFF', frame: '#C0C0C0' },
  { id: 'fluorescent', label: 'Fluorescent', bg: '#00FF00', bar: '#000000', barText: '#00FF00', body: '#FFFFFF', bodyText: '#000000', frame: '#FF00FF' },
  { id: 'ocean', label: 'Ocean', bg: '#008080', bar: '#006666', barText: '#FFFFFF', body: '#99FFFF', bodyText: '#000000', frame: '#66CCCC' },
];

export const DisplayAndColorApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const [scheme31, setScheme31] = useState('default');
  const activeScheme = WIN31_SCHEMES.find((s) => s.id === scheme31) ?? WIN31_SCHEMES[0];

  const previewScreenBg =
    ctx.era === '3.1'
      ? activeScheme.bg
      : ctx.era === 'xp'
        ? ctx.xpVariant === 'Olive Green'
          ? 'linear-gradient(180deg, #5E89CE 0%, #8BB44E 65%, #5C7B2E 100%)'
          : ctx.xpVariant === 'Silver'
            ? 'linear-gradient(180deg, #64748B 0%, #94A3B8 65%, #475569 100%)'
            : 'linear-gradient(180deg, #245DDA 0%, #7CC4F8 58%, #4BA42E 60%, #2D7A1E 100%)'
        : '#008080';

  return (
    <AppletShell
      ctx={ctx}
      title={
        ctx.era === '3.1'
          ? ctx.isFa
            ? 'رنگ‌ها (Color — Windows 3.1)'
            : 'Color Schemes (Windows 3.1)'
          : ctx.isFa
            ? 'تنظیمات صفحه‌نمایش (Display Properties)'
            : 'Display Properties'
      }
      onApply={() =>
        emitOsNotification({
          title: ctx.isFa ? 'تنظیمات نمایشگر اعمال شد' : 'Display Settings Applied',
          body: ctx.era === '3.1' ? activeScheme.label : `CRT: ${ctx.crtEnabled ? 'ON' : 'OFF'}`,
          appName: 'Display Properties',
          iconKind: 'system',
        })
      }
    >
      <div className="space-y-3">
        {/* Miniature Live CRT / Monitor Mockup */}
        <div className="mx-auto max-w-[260px] p-3 bg-[#A0A0A0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]">
          <div
            className="h-28 border-2 border-black relative overflow-hidden p-2 flex flex-col justify-between"
            style={{ background: previewScreenBg }}
          >
            <div
              className="w-36 border border-black shadow"
              style={{
                background: ctx.era === '3.1' ? activeScheme.frame : '#ECE9D8',
              }}
            >
              <div
                className="px-1.5 py-0.5 text-[9px] font-bold flex justify-between"
                style={{
                  background:
                    ctx.era === '3.1'
                      ? activeScheme.bar
                      : ctx.era === 'xp'
                        ? '#0054E3'
                        : '#000080',
                  color: ctx.era === '3.1' ? activeScheme.barText : '#FFFFFF',
                }}
              >
                <span>{ctx.era === '3.1' ? 'Active Window' : 'Sample'}</span>
                <span>×</span>
              </div>
              <div
                className="px-2 py-2 text-[9px] font-bold"
                style={{
                  background: ctx.era === '3.1' ? activeScheme.body : '#FFFFFF',
                  color: ctx.era === '3.1' ? activeScheme.bodyText : '#000000',
                }}
              >
                {ctx.era === '3.1' ? activeScheme.label : 'Windows Text'}
              </div>
            </div>
            {ctx.crtEnabled && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, #000 0px, #000 1px, transparent 1px, transparent 3px)',
                }}
              />
            )}
          </div>
        </div>

        {ctx.era === '3.1' && (
          <fieldset className="border border-[#808080] p-2.5 space-y-1.5">
            <legend className="px-1 font-bold">
              {ctx.isFa ? 'طرح رنگی ۱۹۹۲ (Color Schemes)' : 'Color Schemes (1992)'}
            </legend>
            <select
              value={scheme31}
              onChange={(e) => setScheme31(e.target.value)}
              className="w-full bg-white border border-black px-2 py-1 text-[11px]"
            >
              {WIN31_SCHEMES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1 pt-1">
              {WIN31_SCHEMES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setScheme31(s.id)}
                  className={getBtnClass('3.1', scheme31 === s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="border border-[#808080] p-2.5 space-y-2">
          <legend className="px-1 font-bold">
            {ctx.isFa ? 'کنترل‌های زنده نمایشگر' : 'Live Display Controls'}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={ctx.crtEnabled} onChange={(e) => ctx.setCrtEnabled(e.target.checked)} />
              <span>{ctx.isFa ? 'خطوط مانیتور CRT' : 'CRT Scanlines'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={ctx.bezelEnabled} onChange={(e) => ctx.setBezelEnabled(e.target.checked)} />
              <span>{ctx.isFa ? 'قاب فیزیکی CRT' : 'CRT Bezel'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={ctx.nightLight} onChange={(e) => ctx.setNightLight(e.target.checked)} />
              <span>{ctx.isFa ? 'نور شب گرم (Night Light)' : 'Night Light'}</span>
            </label>
            <button
              type="button"
              onClick={() => {
                ctx.setBezelEnabled(true);
                ctx.onTriggerDegauss();
              }}
              className={getBtnClass(ctx.era)}
            >
              {ctx.isFa ? 'ضربه DEGAUSS' : 'DEGAUSS Pulse'}
            </button>
          </div>

          {ctx.era === '95' && (
            <div className="flex items-center gap-2 pt-1 border-t border-[#808080]/40">
              <span>{ctx.isFa ? 'نسخه:' : 'Edition:'}</span>
              <button type="button" onClick={() => ctx.onChangeWin9xEdition('95')} className={getBtnClass('95', ctx.win9xEdition === '95')}>
                Windows 95
              </button>
              <button type="button" onClick={() => ctx.onChangeWin9xEdition('98')} className={getBtnClass('95', ctx.win9xEdition === '98')}>
                Windows 98 SE
              </button>
            </div>
          )}

          {ctx.era === 'xp' && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#808080]/40">
              <span>{ctx.isFa ? 'رنگ تم Luna:' : 'Luna Color Scheme:'}</span>
              {(['Luna Blue', 'Olive Green', 'Silver'] as const).map((theme) => (
                <button
                  key={theme}
                  type="button"
                  onClick={() => ctx.onChangeXpVariant(theme)}
                  className={getBtnClass('xp', ctx.xpVariant === theme)}
                >
                  {theme}
                </button>
              ))}
            </div>
          )}
        </fieldset>
      </div>
    </AppletShell>
  );
};

/* 5. Date/Time Applet (Live Analog SVG Clock + Calendar + Timezones) */
const TIMEZONES = [
  { id: 'tehran', label: '(GMT+03:30) Tehran', offsetMin: 210 },
  { id: 'redmond', label: '(GMT-08:00) Pacific Time (Redmond)', offsetMin: -480 },
  { id: 'london', label: '(GMT+00:00) Greenwich Mean Time : London', offsetMin: 0 },
  { id: 'berlin', label: '(GMT+01:00) Amsterdam, Berlin, Munich', offsetMin: 60 },
];

export const DateTimeApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const [now, setNow] = useState(() => new Date());
  const [tzId, setTzId] = useState('tehran');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const tz = TIMEZONES.find((t) => t.id === tzId) ?? TIMEZONES[0];
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const local = new Date(utcMs + tz.offsetMin * 60000);
  const sec = local.getSeconds();
  const min = local.getMinutes();
  const hr = local.getHours() % 12;

  const year = local.getFullYear();
  const month = local.getMonth();
  const day = local.getDate();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDow = new Date(year, month, 1).getDay();

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'تاریخ و ساعت (Date/Time)' : 'Date/Time Properties'}>
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <fieldset className="border border-[#808080] p-2.5 bg-white">
            <legend className="px-1 font-bold">{ctx.isFa ? 'تاریخ' : 'Date'}</legend>
            <div className="text-center font-bold mb-1">
              {local.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
            </div>
            <div className="grid grid-cols-7 gap-0.5 text-center text-[9.5px]">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div key={i} className="font-bold text-[#000080]">
                  {d}
                </div>
              ))}
              {Array.from({ length: firstDow }).map((_, i) => (
                <div key={`b-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const n = idx + 1;
                return (
                  <div
                    key={n}
                    className={n === day ? 'bg-[#000080] text-white font-bold' : ''}
                  >
                    {n}
                  </div>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="border border-[#808080] p-2.5 flex flex-col items-center justify-center gap-2 bg-white">
            <legend className="px-1 font-bold">{ctx.isFa ? 'ساعت' : 'Time'}</legend>
            <svg width="106" height="106" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="46" fill="#FFFFF5" stroke="#000000" strokeWidth="2.5" />
              <circle cx="50" cy="50" r="41" fill="none" stroke="#008080" strokeWidth="1" />
              {Array.from({ length: 12 }).map((_, i) => {
                const a = (i * 30 * Math.PI) / 180;
                return (
                  <circle
                    key={i}
                    cx={50 + Math.sin(a) * 35}
                    cy={50 - Math.cos(a) * 35}
                    r={i % 3 === 0 ? 2.4 : 1.3}
                    fill="#000080"
                  />
                );
              })}
              <line
                x1="50"
                y1="50"
                x2={50 + Math.sin(((hr + min / 60) * 30 * Math.PI) / 180) * 24}
                y2={50 - Math.cos(((hr + min / 60) * 30 * Math.PI) / 180) * 24}
                stroke="#000000"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <line
                x1="50"
                y1="50"
                x2={50 + Math.sin((min * 6 * Math.PI) / 180) * 32}
                y2={50 - Math.cos((min * 6 * Math.PI) / 180) * 32}
                stroke="#000080"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <line
                x1="50"
                y1="50"
                x2={50 + Math.sin((sec * 6 * Math.PI) / 180) * 35}
                y2={50 - Math.cos((sec * 6 * Math.PI) / 180) * 35}
                stroke="#CC0000"
                strokeWidth="1.2"
              />
              <circle cx="50" cy="50" r="3" fill="#000000" />
            </svg>
            <div className="font-mono font-bold text-xs">
              {local.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
          </fieldset>
        </div>

        <fieldset className="border border-[#808080] p-2 space-y-1">
          <legend className="px-1 font-bold">{ctx.isFa ? 'منطقه زمانی (Time Zone)' : 'Time Zone'}</legend>
          <select
            value={tzId}
            onChange={(e) => setTzId(e.target.value)}
            className="w-full bg-white border border-[#808080] px-2 py-1 text-[11px]"
          >
            {TIMEZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.label}
              </option>
            ))}
          </select>
        </fieldset>
      </div>
    </AppletShell>
  );
};

/* 6. Sounds Applet */
export const SoundsApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const events =
    ctx.era === '3.1'
      ? [
          { id: 'tada', label: 'TADA.WAV — Windows Start' },
          { id: 'chord', label: 'CHORD.WAV — Critical Error' },
          { id: 'chimes', label: 'CHIMES.WAV — Windows Exit' },
          { id: 'ding', label: 'DING.WAV — Default Beep' },
        ]
      : [
          { id: 'logon', label: 'Windows Logon' },
          { id: 'logoff', label: 'Windows Logoff' },
          { id: 'critical', label: 'Critical Stop' },
          { id: 'device', label: 'Device Connect (PnP)' },
          { id: 'beep', label: 'Default Beep' },
        ];
  const [selected, setSelected] = useState(events[0].id);

  const playEvent = (id: string) => {
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
      if (id === 'tada' || id === 'logon') {
        soundEngine.playStartupChime(ctx.era === '95' ? ctx.win9xEdition : ctx.era);
      } else if (id === 'chimes' || id === 'logoff') {
        soundEngine.playShutdownChime(ctx.era === '95' ? ctx.win9xEdition : ctx.era);
      } else if (id === 'chord' || id === 'critical') {
        soundEngine.playErrorStop(ctx.era);
      } else if (id === 'device') {
        playHardwarePlugChime(ctx.muted);
      } else {
        playPcSpeakerBell(ctx.muted);
      }
    } catch {
      /* ignore */
    }
  };

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'صداها و چندرسانه‌ای (Sounds)' : 'Sounds and Audio Devices'}>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold">
            {ctx.isFa ? 'میزان صدا:' : 'Volume:'} {ctx.muted ? 'MUTED' : `${ctx.soundVolume}%`}
          </span>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={ctx.muted} onChange={(e) => ctx.setMuted(e.target.checked)} />
            <span>{ctx.isFa ? 'بی‌صدا (Mute)' : 'Mute'}</span>
          </label>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={ctx.soundVolume}
          onChange={(e) => ctx.setSoundVolume(Number(e.target.value))}
          className="w-full accent-[#000080]"
        />
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={ctx.hwAcoustics}
            onChange={(e) => ctx.setHwAcoustics(e.target.checked)}
          />
          <span>{ctx.isFa ? 'صدای فن و هارددیسک قدیمی' : 'Retro PC Fan & HDD Acoustics'}</span>
        </label>

        <div className="border border-[#808080] bg-white max-h-[155px] overflow-y-auto">
          {events.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setSelected(ev.id)}
              onDoubleClick={() => playEvent(ev.id)}
              className={`w-full text-start px-2.5 py-1.5 cursor-pointer ${
                selected === ev.id ? 'bg-[#000080] text-white font-bold' : 'hover:bg-[#E2E8F0]'
              }`}
            >
              {ev.label}
            </button>
          ))}
        </div>

        <button type="button" onClick={() => playEvent(selected)} className={getBtnClass(ctx.era, true)}>
          {ctx.isFa ? 'پخش صدای انتخاب‌شده' : 'Play Selected Sound'}
        </button>
      </div>
    </AppletShell>
  );
};

/* 7. Modems 56k Applet (Win 95 / 98 SE ONLY) */
export const Modems56kApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const [diagLines, setDiagLines] = useState<string[]>([]);
  const [running, setRunning] = useState(false);

  const runDiag = () => {
    if (running) return;
    setRunning(true);
    setDiagLines([]);
    playDialUpBurst(ctx.muted);
    const lines = [
      'COM3: USRobotics 56K Faxmodem V.90',
      'ATQ0V1E0  →  OK',
      'ATI3      →  U.S. Robotics 56K FAX INT V4.9.1',
      'ATI6      →  Link Diagnostics OK (56000 bps)',
      'ATDT 1998 →  CONNECT 49333/ARQ/V90/LAPM',
    ];
    lines.forEach((line, idx) => {
      window.setTimeout(() => {
        setDiagLines((prev) => [...prev, line]);
        if (idx === lines.length - 1) setRunning(false);
      }, (idx + 1) * 300);
    });
  };

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'مودم ۵۶k (Modems Properties)' : 'Modems Properties (56K)'} hideApply>
      <div className="space-y-3">
        <div className="p-2.5 bg-white border border-[#808080] space-y-1">
          <div className="font-bold">USRobotics 56K Faxmodem V.90 (COM3)</div>
          <div className="text-[10.5px] text-[#555]">
            {ctx.isFa ? 'پورت: COM3 · حداکثر سرعت: 115200 bps' : 'Port: COM3 · Max Speed: 115200 bps'}
          </div>
        </div>

        <button type="button" disabled={running} onClick={runDiag} className={getBtnClass(ctx.era, true)}>
          {running
            ? ctx.isFa
              ? 'در حال ارسال دستورات AT...'
              : 'Querying Modem...'
            : ctx.isFa
              ? 'اطلاعات بیشتر / عیب‌یابی AT'
              : 'More Info / Run Diagnostics'}
        </button>

        <pre
          dir="ltr"
          className="p-2.5 bg-black text-[#33FF66] font-mono text-[10px] min-h-[115px] border-2 border-[#808080] overflow-x-auto"
        >
          {diagLines.length === 0
            ? 'Ready. Click "More Info / Run Diagnostics" to send AT commands...'
            : diagLines.join('\n')}
        </pre>
      </div>
    </AppletShell>
  );
};

/* 8. System Properties + Embedded Device Manager */
export const SystemDeviceManagerApplet: React.FC<{
  ctx: ClassicAppletContext;
  initialTab?: 'general' | 'devmgr' | 'profiles' | 'performance';
}> = ({ ctx, initialTab = 'general' }) => {
  const userProfile = useUserProfile();
  const profile = useMemo(
    () => resolveEraHardwareProfile(ctx.era, ctx.win9xEdition, '8.1'),
    [ctx.era, ctx.win9xEdition],
  );
  const [subTab, setSubTab] = useState<'general' | 'devmgr' | 'profiles' | 'performance'>(initialTab);
  const [expanded, setExpanded] = useState<Partial<Record<DeviceCategoryId, boolean>>>({
    computer: true,
    display: true,
    sound: true,
  });
  const [selected, setSelected] = useState<DeviceNodeItem | null>(
    profile.categories[1]?.devices[0] ?? null,
  );
  const [updatedDrivers, setUpdatedDrivers] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const scanHw = () => {
    setScanning(true);
    playHardwarePlugChime(ctx.muted);
    window.setTimeout(() => {
      setScanning(false);
      emitOsNotification({
        title: ctx.isFa ? 'اسکن سخت‌افزار کامل شد' : 'Scan for Hardware Changes',
        body: `${profile.osTitleEn} — 7 device classes verified.`,
        appName: 'Device Manager',
        iconKind: 'system',
      });
    }, 850);
  };

  const updateDriver = (dev: DeviceNodeItem) => {
    if (updatingId) return;
    setUpdatingId(dev.id);
    window.setTimeout(() => {
      const next = bumpDriverPatch(updatedDrivers[dev.id] ?? dev.driverVersion);
      setUpdatedDrivers((prev) => ({ ...prev, [dev.id]: next }));
      setUpdatingId(null);
      playHardwarePlugChime(ctx.muted);
      emitOsNotification({
        title: ctx.isFa ? 'درایور به‌روز شد' : 'Driver Updated',
        body: `${dev.name} → v${next}`,
        appName: 'Device Manager',
        iconKind: 'system',
      });
    }, 1100);
  };

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'مشخصات سیستم (System Properties)' : 'System Properties'} hideApply>
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-1 border-b border-[#808080] pb-0">
          {(
            [
              ['general', ctx.isFa ? 'عمومی' : 'General'],
              ['devmgr', ctx.isFa ? 'مدیریت دستگاه‌ها' : 'Device Manager'],
              ['profiles', ctx.isFa ? 'پروفایل سخت‌افزار' : 'Hardware Profiles'],
              ['performance', ctx.isFa ? 'کارایی' : 'Performance'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={
                ctx.era === 'xp'
                  ? `px-3 py-1 text-[11px] rounded-t-[3px] border border-b-0 cursor-pointer ${
                      subTab === id
                        ? 'bg-white text-black font-bold border-[#919B9C] border-t-[2.5px] border-t-[#E68B2C] -mb-px'
                        : 'bg-[#ECE9D8] text-[#333] border-[#ACA899] hover:bg-[#F5F4EA]'
                    }`
                  : getBtnClass(ctx.era, subTab === id)
              }
            >
              {label}
            </button>
          ))}
        </div>

        {subTab === 'general' && (
          <div className="p-3 bg-white border border-[#808080] space-y-1.5 font-mono text-[11px]">
            <div className="font-bold text-[#000080]">{profile.osTitleEn}</div>
            <div>Build: {profile.build}</div>
            <div>Registered to: {userProfile.displayName} ({userProfile.computerName})</div>
            <div>Processor: {profile.cpu}</div>
            <div>Memory: {profile.ram}</div>
            <div>Display: {profile.gpu}</div>
            <div>Storage: {profile.storage}</div>
          </div>
        )}

        {subTab === 'devmgr' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center gap-2">
              <span className="font-bold">{userProfile.computerName}</span>
              <button type="button" disabled={scanning} onClick={scanHw} className={getBtnClass(ctx.era)}>
                {scanning ? (ctx.isFa ? 'اسکن...' : 'Scanning...') : ctx.isFa ? 'اسکن سخت‌افزار' : 'Scan for Hardware Changes'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="bg-white border border-[#808080] p-1.5 max-h-[200px] overflow-y-auto space-y-0.5">
                {profile.categories.map((cat) => {
                  const open = Boolean(expanded[cat.id]);
                  return (
                    <div key={cat.id}>
                      <button
                        type="button"
                        onClick={() => setExpanded((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))}
                        className="w-full text-start px-1 py-0.5 font-bold hover:bg-[#E2E8F0] cursor-pointer"
                      >
                        {open ? '[-] ' : '[+] '}
                        {ctx.isFa ? cat.labelFa : cat.labelEn}
                      </button>
                      {open &&
                        cat.devices.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => setSelected(d)}
                            className={`w-full text-start ps-5 pe-1 py-0.5 truncate cursor-pointer ${
                              selected?.id === d.id ? 'bg-[#000080] text-white' : 'hover:bg-[#EEF2F7]'
                            }`}
                          >
                            {d.name}
                          </button>
                        ))}
                    </div>
                  );
                })}
              </div>
              <div className="bg-white border border-[#808080] p-2.5 flex flex-col justify-between gap-2">
                {selected ? (
                  <>
                    <div className="space-y-1 text-[10.5px]">
                      <div className="font-bold border-b border-[#D4D0C8] pb-1">{selected.name}</div>
                      <div>Vendor: {selected.vendor}</div>
                      <div className="font-mono">Driver: {updatedDrivers[selected.id] ?? selected.driverVersion}</div>
                      <div className="font-mono">Resource: {selected.resource}</div>
                      <div className="text-[#006600] font-semibold">
                        {ctx.isFa ? selected.statusFa : selected.statusEn}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={updatingId !== null}
                      onClick={() => updateDriver(selected)}
                      className={getBtnClass(ctx.era, true)}
                    >
                      {updatingId === selected.id
                        ? ctx.isFa
                          ? 'در حال نصب...'
                          : 'Updating...'
                        : ctx.isFa
                          ? 'به‌روزرسانی درایور...'
                          : 'Update Driver...'}
                    </button>
                  </>
                ) : (
                  <div className="opacity-65">{ctx.isFa ? 'یک دستگاه انتخاب کنید.' : 'Select a device.'}</div>
                )}
              </div>
            </div>
          </div>
        )}

        {subTab === 'profiles' && (
          <div className="p-3 bg-white border border-[#808080] space-y-2">
            <div className="font-bold">Original Configuration (Current)</div>
            <div className="text-[10.5px] text-[#555]">
              {ctx.isFa
                ? 'تمام ۷ کلاس سخت‌افزاری بدون تداخل IRQ فعال هستند.'
                : 'All 7 hardware device classes loaded with zero IRQ conflicts.'}
            </div>
          </div>
        )}

        {subTab === 'performance' && (
          <div className="p-3 bg-white border border-[#808080] space-y-1.5 font-mono text-[11px]">
            <div>Memory: {profile.ram}</div>
            <div>System Resources: 89% free</div>
            <div>File System: {ctx.era === '95' && ctx.win9xEdition === '95' ? 'FAT16 32-bit' : ctx.era === 'xp' ? 'NTFS' : 'FAT32'}</div>
            <div>Virtual Memory: Managed by Windows</div>
          </div>
        )}
      </div>
    </AppletShell>
  );
};

/* 9. Fonts Applet */
const CLASSIC_FONTS = [
  { name: 'MS Sans Serif', family: 'Tahoma, Arial, sans-serif' },
  { name: 'Fixedsys', family: 'Courier New, monospace' },
  { name: 'Courier New', family: 'Courier New, monospace' },
  { name: 'Times New Roman', family: 'Times New Roman, serif' },
  { name: 'Tahoma', family: 'Tahoma, sans-serif' },
  { name: 'Comic Sans MS', family: '"Comic Sans MS", cursive, sans-serif' },
];

export const FontsApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const [fontName, setFontName] = useState(CLASSIC_FONTS[0].name);
  const [fontSize, setFontSize] = useState(18);
  const active = CLASSIC_FONTS.find((f) => f.name === fontName) ?? CLASSIC_FONTS[0];

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'فونت‌های سیستم (Fonts)' : 'Fonts'} hideApply>
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={fontName}
            onChange={(e) => setFontName(e.target.value)}
            className="bg-white border border-[#808080] px-2 py-1"
          >
            {CLASSIC_FONTS.map((f) => (
              <option key={f.name} value={f.name}>
                {f.name}
              </option>
            ))}
          </select>
          <select
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="bg-white border border-[#808080] px-2 py-1"
          >
            {[12, 16, 18, 24, 30].map((s) => (
              <option key={s} value={s}>
                {s} pt
              </option>
            ))}
          </select>
        </div>
        <div
          dir="ltr"
          className="p-4 bg-white border border-[#808080] min-h-[150px] space-y-2"
          style={{ fontFamily: active.family }}
        >
          <div className="text-xs text-[#555] border-b border-[#D4D0C8] pb-1">
            {active.name} — TrueType / Bitmap Preview
          </div>
          <div style={{ fontSize }}>The quick brown fox jumps over the lazy dog.</div>
          <div style={{ fontSize: Math.max(12, fontSize - 4) }}>
            ABCDEFGHIJKLMNOPQRSTUVWXYZ · 0123456789
          </div>
        </div>
      </div>
    </AppletShell>
  );
};

/* 10. Keyboard Applet */
export const KeyboardApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const [repeatDelay, setRepeatDelay] = useState(40);
  const [repeatRate, setRepeatRate] = useState(75);
  const [testText, setTestText] = useState('');

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'صفحه‌کلید (Keyboard Properties)' : 'Keyboard Properties'}>
      <div className="space-y-3">
        <fieldset className="border border-[#808080] p-2.5 space-y-2">
          <legend className="px-1 font-bold">
            {ctx.isFa ? 'تکرار کاراکتر (Character repeat)' : 'Character repeat'}
          </legend>
          <div>
            <div className="flex justify-between text-[10px]">
              <span>Repeat delay</span>
              <span>{repeatDelay}%</span>
            </div>
            <input type="range" min={10} max={100} value={repeatDelay} onChange={(e) => setRepeatDelay(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between text-[10px]">
              <span>Repeat rate</span>
              <span>{repeatRate}%</span>
            </div>
            <input type="range" min={10} max={100} value={repeatRate} onChange={(e) => setRepeatRate(Number(e.target.value))} className="w-full" />
          </div>
          <div className="space-y-1">
            <label className="block font-semibold">
              {ctx.isFa ? 'برای آزمایش سرعت تکرار اینجا تایپ کنید:' : 'Click here and hold down a key to test repeat rate:'}
            </label>
            <input
              type="text"
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              placeholder="Type here..."
              className="w-full bg-white border border-[#808080] px-2 py-1 select-text"
            />
          </div>
        </fieldset>
      </div>
    </AppletShell>
  );
};

/* 11. User Accounts Applet (Iconic Deep-Blue #5A7EDC XP Wizard!) */
export const UserAccountsApplet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const profile = useUserProfile();
  const [name, setName] = useState(profile.displayName);
  const [pcName, setPcName] = useState(profile.computerName);
  const [avatarId, setAvatarId] = useState(profile.eraAvatars.xp);
  const [guestOn, setGuestOn] = useState(false);
  const [taskView, setTaskView] = useState<'hub' | 'name' | 'picture'>('hub');

  const handleSave = () => {
    saveUserProfile({
      displayName: name,
      computerName: pcName,
      eraAvatars: { ...profile.eraAvatars, xp: avatarId },
    });
    playHardwarePlugChime(ctx.muted);
    emitOsNotification({
      title: ctx.isFa ? 'حساب کاربری XP به‌روز شد' : 'XP User Account Updated',
      body: `${name} @ ${pcName.toUpperCase()}`,
      appName: 'User Accounts',
      iconKind: 'system',
    });
  };

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'حساب‌های کاربری (User Accounts)' : 'User Accounts'} onApply={handleSave}>
      <div
        className="rounded overflow-hidden text-white min-h-[265px] flex flex-col justify-between p-4 border border-[#003C74]"
        style={{ background: 'linear-gradient(180deg, #5A7EDC 0%, #6B8CE5 58%, #4A6CC8 100%)' }}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-white/25 pb-2">
            <h3 className="text-base font-bold drop-shadow-sm">
              {ctx.isFa ? 'یک کار انتخاب کنید...' : 'Pick a task...'}
            </h3>
            {taskView !== 'hub' && (
              <button
                type="button"
                onClick={() => setTaskView('hub')}
                className="text-[10.5px] underline text-[#DCE9FF] hover:text-white cursor-pointer"
              >
                {ctx.isFa ? '← بازگشت به فهرست' : '← Back to tasks'}
              </button>
            )}
          </div>

          {taskView === 'hub' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2 text-[11.5px]">
                <button
                  type="button"
                  onClick={() => setTaskView('name')}
                  className="w-full text-start px-2.5 py-2 rounded bg-white/10 hover:bg-white/20 border border-white/20 cursor-pointer font-semibold"
                >
                  ▸ {ctx.isFa ? 'تغییر نام و مشخصات حساب' : 'Change an account / name'}
                </button>
                <button
                  type="button"
                  onClick={() => setTaskView('picture')}
                  className="w-full text-start px-2.5 py-2 rounded bg-white/10 hover:bg-white/20 border border-white/20 cursor-pointer font-semibold"
                >
                  ▸ {ctx.isFa ? 'تغییر تصویر حساب کاربری' : 'Change my picture'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGuestOn((v) => !v);
                    playSnapPop(ctx.muted);
                  }}
                  className="w-full text-start px-2.5 py-2 rounded bg-white/10 hover:bg-white/20 border border-white/20 cursor-pointer font-semibold"
                >
                  ▸{' '}
                  {guestOn
                    ? ctx.isFa
                      ? 'خاموش کردن حساب مهمان (Guest: ON)'
                      : 'Turn Guest account off (Guest: ON)'
                    : ctx.isFa
                      ? 'روشن کردن حساب مهمان (Guest: OFF)'
                      : 'Turn Guest account on (Guest: OFF)'}
                </button>
              </div>

              <div className="p-3 rounded-lg bg-[#2D52B3]/60 border border-white/25 space-y-2">
                <div className="text-[11px] font-bold text-[#FFE89C]">
                  {ctx.isFa ? 'یا یک حساب را انتخاب کنید:' : 'or pick an account to change'}
                </div>
                <button
                  type="button"
                  onClick={() => setTaskView('picture')}
                  className="w-full flex items-center gap-2.5 p-2 rounded bg-white/12 hover:bg-white/25 cursor-pointer text-start"
                >
                  <div className="p-0.5 rounded bg-white shadow">
                    <EraAvatarSvg era="xp" avatarId={avatarId} displayName={name} size={38} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-xs truncate">{name}</div>
                    <div className="text-[10px] text-[#DCE9FF]">Computer administrator</div>
                    <div className="text-[9.5px] font-mono text-[#BFD4F5]">{pcName}</div>
                  </div>
                </button>
                <div className="flex items-center justify-between px-2 py-1 text-[10.5px] bg-white/10 rounded">
                  <span>Guest</span>
                  <span className={guestOn ? 'text-[#9CFF8C] font-bold' : 'text-[#FFD1A1]'}>
                    {guestOn ? 'Guest account is on' : 'Guest account is off'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {taskView === 'name' && (
            <div className="max-w-sm space-y-2.5 p-3 rounded bg-white/12 border border-white/25">
              <div>
                <label className="block text-[10.5px] mb-1">
                  {ctx.isFa ? 'نام جدید حساب:' : 'Type a new name for your account:'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white text-black border border-[#003C74] px-2.5 py-1 font-bold select-text"
                />
              </div>
              <div>
                <label className="block text-[10.5px] mb-1">
                  {ctx.isFa ? 'نام رایانه (PC Name):' : 'Computer name:'}
                </label>
                <input
                  type="text"
                  value={pcName}
                  onChange={(e) => setPcName(e.target.value)}
                  className="w-full bg-white text-black border border-[#003C74] px-2.5 py-1 font-mono select-text"
                />
              </div>
              <button type="button" onClick={handleSave} className={getBtnClass('xp', true)}>
                {ctx.isFa ? 'تغییر نام' : 'Change Name'}
              </button>
            </div>
          )}

          {taskView === 'picture' && (
            <div className="space-y-2.5 p-3 rounded bg-white text-black border border-[#003C74]">
              <div className="font-bold text-[#003399]">
                {ctx.isFa ? 'یک تصویر جدید برای حساب انتخاب کنید:' : 'Pick a new picture for your account:'}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {ERA_AVATARS.xp.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    className={`p-1.5 rounded border flex flex-col items-center gap-1 cursor-pointer bg-white ${
                      avatarId === av.id ? 'border-2 border-[#0054E3] bg-[#E1F0FF]' : 'border-[#94A3B8]'
                    }`}
                  >
                    <EraAvatarSvg era="xp" avatarId={av.id} displayName={name} size={36} />
                    <span className="text-[9px] truncate w-full text-center">{av.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppletShell>
  );
};

/* 12. Win 3.1 Desktop Applet */
export const Desktop31Applet: React.FC<{ ctx: ClassicAppletContext }> = ({ ctx }) => {
  const mode = useRealismStore((s) => s.screensaverMode);
  const setMode = useRealismStore((s) => s.setScreensaverMode);
  const openScreensaver = useRealismStore((s) => s.openScreensaver);
  const [pattern, setPattern] = useState('50% Gray');

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'دسکتاپ (Desktop — Windows 3.1)' : 'Desktop (Windows 3.1)'}>
      <div className="space-y-3">
        <fieldset className="border border-[#808080] p-2.5 space-y-1.5">
          <legend className="px-1 font-bold">Pattern / Wallpaper</legend>
          <select value={pattern} onChange={(e) => setPattern(e.target.value)} className="w-full bg-white border border-black px-2 py-1">
            <option>50% Gray</option>
            <option>Boxes</option>
            <option>Diamond</option>
            <option>Weave</option>
            <option>Scottie</option>
          </select>
        </fieldset>
        <fieldset className="border border-[#808080] p-2.5 space-y-2">
          <legend className="px-1 font-bold">Screen Saver</legend>
          <div className="flex flex-wrap gap-1.5">
            {(['pipes', 'starfield', 'mystify'] as ScreensaverMode[]).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={getBtnClass('3.1', mode === m)}>
                {m === 'pipes' ? '3D Pipes' : m === 'starfield' ? 'Starfield' : 'Mystify'}
              </button>
            ))}
          </div>
          <button type="button" onClick={openScreensaver} className={getBtnClass('3.1', true)}>
            {ctx.isFa ? 'آزمایش محافظ صفحه' : 'Test Screen Saver'}
          </button>
        </fieldset>
      </div>
    </AppletShell>
  );
};

/* 13. Ports / Printers / 386 Enhanced / International / Accessibility */
export const PortsPrinters386Applet: React.FC<{
  ctx: ClassicAppletContext;
  mode: 'ports' | 'printers' | 'enhanced386' | 'international' | 'accessibility';
}> = ({ ctx, mode }) => {
  const [port, setPort] = useState('COM1');
  const [baud, setBaud] = useState('9600');
  const [swapMb, setSwapMb] = useState(16);
  const [dateFmt, setDateFmt] = useState('MM/DD/YY');
  const testTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (testTimer.current) window.clearTimeout(testTimer.current);
  }, []);

  if (mode === 'ports') {
    return (
      <AppletShell ctx={ctx} title="Ports (COM1–COM4)">
        <div className="space-y-2.5 bg-white border border-[#808080] p-3">
          <div className="flex flex-wrap gap-1.5">
            {['COM1', 'COM2', 'COM3', 'COM4'].map((p) => (
              <button key={p} type="button" onClick={() => setPort(p)} className={getBtnClass(ctx.era, port === p)}>
                {p}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span>Baud Rate:</span>
            <select value={baud} onChange={(e) => setBaud(e.target.value)} className="border border-black px-2 py-0.5 bg-white">
              {['2400', '9600', '19200', '57600', '115200'].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </div>
          <div className="text-[10.5px] font-mono text-[#000080]">
            {port}: {baud} bps · 8 Data bits · Parity None · 1 Stop bit
          </div>
        </div>
      </AppletShell>
    );
  }

  if (mode === 'printers') {
    return (
      <AppletShell ctx={ctx} title={ctx.isFa ? 'چاپگرها و فکس‌ها (Printers)' : 'Printers & Faxes'} hideApply>
        <div className="space-y-2.5 bg-white border border-[#808080] p-3">
          <div className="font-bold">HP LaserJet III (LPT1:) — Default Printer</div>
          <div className="text-[10.5px] text-[#555]">Generic / Text Only (COM1:) — Ready</div>
          <button
            type="button"
            onClick={() => {
              playHardwarePlugChime(ctx.muted);
              emitOsNotification({
                title: ctx.isFa ? 'صفحه آزمایشی ارسال شد' : 'Test Page Sent',
                body: 'HP LaserJet III on LPT1: spooled 1 page.',
                appName: 'Printers',
                iconKind: 'system',
              });
            }}
            className={getBtnClass(ctx.era, true)}
          >
            {ctx.isFa ? 'چاپ صفحه آزمایشی' : 'Print Test Page'}
          </button>
        </div>
      </AppletShell>
    );
  }

  if (mode === 'enhanced386') {
    return (
      <AppletShell ctx={ctx} title="386 Enhanced Mode">
        <div className="space-y-2.5 bg-white border border-[#808080] p-3">
          <div className="font-bold">Virtual Memory Swap File (386SPART.PAR)</div>
          <div className="flex justify-between text-[10.5px]">
            <span>Permanent Swap Size</span>
            <span className="font-mono font-bold">{swapMb} MB</span>
          </div>
          <input type="range" min={4} max={64} value={swapMb} onChange={(e) => setSwapMb(Number(e.target.value))} className="w-full" />
        </div>
      </AppletShell>
    );
  }

  if (mode === 'accessibility') {
    return (
      <AppletShell ctx={ctx} title={ctx.isFa ? 'دسترسی‌پذیری (Accessibility)' : 'Accessibility Options'}>
        <div className="space-y-2 bg-white border border-[#808080] p-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={ctx.ctrlSonar} onChange={(e) => ctx.setCtrlSonar(e.target.checked)} />
            <span>{ctx.isFa ? 'سونار مکان‌یابی با کلید CTRL' : 'CTRL Pointer Sonar'}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={ctx.pointerTrails} onChange={(e) => ctx.setPointerTrails(e.target.checked)} />
            <span>{ctx.isFa ? 'ردپای اشاره‌گر برای دید بهتر' : 'Mouse Pointer Trails'}</span>
          </label>
        </div>
      </AppletShell>
    );
  }

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'تنظیمات بین‌المللی (International)' : 'International'}>
      <div className="space-y-2.5 bg-white border border-[#808080] p-3">
        <div className="flex items-center gap-2">
          <span>{ctx.isFa ? 'زبان نمایش:' : 'Display Language:'}</span>
          <button type="button" onClick={() => ctx.setLang('fa')} className={getBtnClass(ctx.era, ctx.isFa)}>
            فارسی (RTL)
          </button>
          <button type="button" onClick={() => ctx.setLang('en')} className={getBtnClass(ctx.era, !ctx.isFa)}>
            English (LTR)
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span>Date Format:</span>
          <select value={dateFmt} onChange={(e) => setDateFmt(e.target.value)} className="border border-black px-2 py-0.5 bg-white">
            <option>MM/DD/YY</option>
            <option>DD/MM/YYYY</option>
            <option>YYYY-MM-DD</option>
          </select>
        </div>
      </div>
    </AppletShell>
  );
};

/* 14. Power / Regional / Internet Options Applet */
export const PowerRegionalInternetApplet: React.FC<{
  ctx: ClassicAppletContext;
  mode: 'power' | 'regional' | 'internet';
}> = ({ ctx, mode }) => {
  const [scheme, setScheme] = useState('Home/Office Desk');
  const [cacheMb, setCacheMb] = useState(14.8);

  if (mode === 'power') {
    return (
      <AppletShell ctx={ctx} title={ctx.isFa ? 'مدیریت برق (Power Management)' : 'Power Management'}>
        <div className="space-y-2 bg-white border border-[#808080] p-3">
          <div className="font-bold">{ctx.isFa ? 'طرح مصرف انرژی:' : 'Power scheme:'}</div>
          <select value={scheme} onChange={(e) => setScheme(e.target.value)} className="w-full border border-[#808080] px-2 py-1 bg-white">
            <option>Home/Office Desk</option>
            <option>Portable/Laptop</option>
            <option>Always On</option>
          </select>
          <div className="text-[10.5px] text-[#555]">Turn off monitor: After 15 mins · Standby: Never</div>
        </div>
      </AppletShell>
    );
  }

  if (mode === 'regional') {
    return (
      <AppletShell ctx={ctx} title={ctx.isFa ? 'تنظیمات منطقه‌ای و زبان (Regional)' : 'Regional Settings'}>
        <div className="space-y-2.5 bg-white border border-[#808080] p-3">
          <div className="font-bold">{ctx.isFa ? 'زبان زنده کل شبیه‌ساز:' : 'Live Simulator Language:'}</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => ctx.setLang('fa')} className={getBtnClass(ctx.era, ctx.isFa)}>
              فارسی (FA · RTL)
            </button>
            <button type="button" onClick={() => ctx.setLang('en')} className={getBtnClass(ctx.era, !ctx.isFa)}>
              English (EN · LTR)
            </button>
          </div>
        </div>
      </AppletShell>
    );
  }

  return (
    <AppletShell ctx={ctx} title={ctx.isFa ? 'تنظیمات اینترنت و شبکه' : 'Internet Options / Network'} hideApply>
      <div className="space-y-2.5 bg-white border border-[#808080] p-3">
        <div className="font-bold">
          {ctx.isFa ? `فایل‌های موقت اینترنت: ${cacheMb.toFixed(1)} MB` : `Temporary Internet Files: ${cacheMb.toFixed(1)} MB`}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setCacheMb(0);
              playSnapPop(ctx.muted);
              emitOsNotification({
                title: ctx.isFa ? 'حافظه موقت پاک شد' : 'Cache Cleared',
                body: 'Temporary Internet Files cleared to 0.0 MB.',
                appName: 'Internet Options',
                iconKind: 'system',
              });
            }}
            className={getBtnClass(ctx.era)}
          >
            {ctx.isFa ? 'پاک‌سازی حافظه موقت' : 'Delete Files...'}
          </button>
          <button
            type="button"
            onClick={() => useWindowManager.getState().open('browser')}
            className={getBtnClass(ctx.era, true)}
          >
            {ctx.isFa ? 'باز کردن مرورگر کلاسیک' : 'Open Classic Browser'}
          </button>
        </div>
      </div>
    </AppletShell>
  );
};
