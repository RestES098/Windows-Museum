/**
 * Phase 5F-2C: Opt-In Windows 11 Fluent 2 Mica `Museum Copilot` (Alt+C)
 * - Strictly OFF by default, toggled via subtle Win 11 Taskbar Copilot ribbon icon or Alt+C.
 * - Executes REAL live OS commands in Persian (FA) & English (EN).
 * - Cleans up all typing timers cleanly on unmount/close/era-switch.
 * - Respects getLiveAudioMix() / global Mute. Zero Unicode emojis or dingbats.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { openEventViewer } from '../apps/EventViewerApp';
import { openQuestsPassport } from '../apps/QuestsPassportApp';
import { openSnippingTool } from '../apps/SnippingToolApp';
import { openChessTitans } from '../apps/games/ChessTitansApp';
import { eraRegPath, getValue, useEraSetting, useRegistry, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { emitOsNotification } from '../system/EraNotificationToast';
import { QUEST_DEFINITIONS, getQuestsSnapshot, useQuestsStore } from '../system/questsStore';
import { getLiveAudioMix, updateSystemSettings, useSystemSettings } from '../system/systemSettingsStore';
import { useRealismStore } from './realismStore';

export const WIN11_COPILOT_EVENT = 'wes:toggle-win11-copilot';

export function toggleWin11Copilot(force?: boolean): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<{ force?: boolean }>(WIN11_COPILOT_EVENT, { detail: { force } }));
}

const ACCENT_CYCLE = ['#0067C0', '#7C3AED', '#0F766E', '#DC2626', '#2563EB', '#0D9488'];

function playCopilotChime(): void {
  try {
    const mix = getLiveAudioMix();
    if (!mix.systemSoundsEnabled || mix.master <= 0 || mix.system <= 0) return;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    const now = ctx.currentTime;
    const vol = Math.max(0.03, Math.min(0.07, 0.06 * mix.master * mix.system));
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
      gain.gain.linearRampToValueAtTime(vol, now + idx * 0.06 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.22);
    });
    window.setTimeout(() => void ctx.close().catch(() => {}), 550);
  } catch {
    /* audio unavailable */
  }
}

export const CopilotRibbonSvg: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <defs>
      <linearGradient id="cop-rib-1" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
      <linearGradient id="cop-rib-2" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
    </defs>
    <path d="M12 2.8C7.4 2.8 3.6 6.2 3.6 10.6c0 2.5 1.3 4.8 3.4 6.2l3.2-2.2c-1-.7-1.7-1.8-1.7-3.1 0-2 1.6-3.7 3.7-3.7 2.4 0 4.5 1.9 4.5 4.4 0 3.7-3.2 6.8-7.4 7.3l.7 2.6c5.8-.7 10.4-5 10.4-10.3 0-5.1-3.8-9-8.4-9Z" fill="url(#cop-rib-1)" />
    <path d="M6.2 15.8c1.1 2.2 3.4 3.8 6.1 4.1-.5-1.1-1.3-2.2-2.3-3-1.2-.9-2.5-1.2-3.8-1.1Z" fill="url(#cop-rib-2)" />
  </svg>
);

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

function executeCopilotCommand(raw: string, isFa: boolean): string {
  const q = raw.trim().toLowerCase();
  const sys = useSystem.getState();
  const wm = useWindowManager.getState();
  const reg = useRegistry.getState();
  const settings = getQuestsSnapshot();
  const questDone = Object.keys(settings.completed).length;
  const questTotal = QUEST_DEFINITIONS.length;

  // Time-travel detection
  const eraTargets: Array<{ keys: string[]; era: EraId; label: string }> = [
    { keys: ['1.0', 'win 1', '1985'], era: '1.0', label: 'Windows 1.01' },
    { keys: ['3.1', 'win 3', '1992'], era: '3.1', label: 'Windows 3.1' },
    { keys: ['95', '98', 'win95', 'win98'], era: '95', label: 'Windows 95 / 98 SE' },
    { keys: ['xp', 'bliss', '2001'], era: 'xp', label: 'Windows XP' },
    { keys: ['vista', '2007'], era: 'vista', label: 'Windows Vista' },
    { keys: ['win 7', 'windows 7', 'travel 7', 'go to 7', 'برو به ۷'], era: '7', label: 'Windows 7' },
    { keys: ['win 8', 'windows 8', '8.1', 'برو به ۸'], era: '8', label: 'Windows 8 / 8.1' },
    { keys: ['win 10', 'windows 10', 'برو به ۱۰'], era: '10', label: 'Windows 10' },
  ];
  for (const t of eraTargets) {
    if (t.keys.some((k) => q.includes(k))) {
      sys.switchEra(t.era);
      return isFa
        ? `سفر در زمان به ${t.label} انجام شد.`
        : `Time-traveled to ${t.label}.`;
    }
  }

  // Dark / Light mode toggle
  if (q.includes('dark') || q.includes('light') || q.includes('theme') || q.includes('تیره') || q.includes('روشن') || q.includes('تم')) {
    const curDark = getValue(reg.tree, 'HKEY_CURRENT_USER\\Software\\WindowsSim', 'DarkMode')?.data === 1;
    const nextDark = q.includes('dark') || q.includes('تیره') ? true : q.includes('light') || q.includes('روشن') ? false : !curDark;
    reg.setRegValue('HKEY_CURRENT_USER\\Software\\WindowsSim', 'DarkMode', { type: 'REG_DWORD', data: nextDark ? 1 : 0 });
    reg.setRegValue(eraRegPath('11'), 'ThemeVariant', { type: 'REG_SZ', data: nextDark ? 'Dark' : 'Light' });
    return isFa
      ? `حالت ${nextDark ? 'تیره' : 'روشن'} ویندوز ۱۱ فعال شد.`
      : `Switched Windows 11 to ${nextDark ? 'Dark' : 'Light'} mode.`;
  }

  // Night Light
  if (q.includes('night') || q.includes('شب') || q.includes('نور')) {
    const cur = getValue(reg.tree, 'HKEY_CURRENT_USER\\Software\\WindowsSim', 'NightLight')?.data === 1;
    const next = !cur;
    reg.setRegValue('HKEY_CURRENT_USER\\Software\\WindowsSim', 'NightLight', { type: 'REG_DWORD', data: next ? 1 : 0 });
    updateSystemSettings({ nightLightEnabled: next });
    return isFa
      ? `نور شب ${next ? 'روشن' : 'خاموش'} شد.`
      : `Night light turned ${next ? 'ON' : 'OFF'}.`;
  }

  // Accent swap
  if (q.includes('accent') || q.includes('color') || q.includes('رنگ')) {
    const curAccent = useRealismStore.getState().accentColor;
    const nextIdx = (ACCENT_CYCLE.findIndex((c) => c.toLowerCase() === curAccent.toLowerCase()) + 1) % ACCENT_CYCLE.length;
    const nextHex = ACCENT_CYCLE[nextIdx];
    updateSystemSettings({ win11Accent: nextHex });
    useRealismStore.getState().setAccentColor(nextHex);
    return isFa
      ? `رنگ تاکیدی به ${nextHex} تغییر کرد.`
      : `Accent color updated to ${nextHex}.`;
  }

  // Security scan
  if (q.includes('scan') || q.includes('security') || q.includes('defender') || q.includes('امنیت') || q.includes('اسکن')) {
    wm.open('controlpanel', { initialSection: 'defender' }, { w: 860, h: 580 });
    emitOsNotification({
      title: isFa ? 'امنیت ویندوز ۱۱' : 'Windows Security',
      body: isFa ? 'بررسی سریع آغاز شد — تهدیدی یافت نشد.' : 'Quick scan opened — 0 threats detected.',
      appName: 'Windows Security',
      iconKind: 'system',
    });
    return isFa
      ? 'بخش Windows Security باز شد. بررسی سریع آماده است.'
      : 'Opened Windows Security so you can review protection & run a Quick Scan.';
  }

  // Snipping Tool
  if (q.includes('snip') || q.includes('screenshot') || q.includes('اسکرین') || q.includes('برش')) {
    openSnippingTool();
    return isFa ? 'ابزار Snipping Tool باز شد.' : 'Snipping Tool launched.';
  }

  // Chess Titans
  if (q.includes('chess') || q.includes('شطرنج')) {
    openChessTitans();
    return isFa ? 'بازی Chess Titans اجرا شد.' : 'Launched Chess Titans.';
  }

  // Event Viewer
  if (q.includes('event') || q.includes('رویداد')) {
    openEventViewer();
    return isFa ? 'گزارش رویدادها (Event Viewer) باز شد.' : 'Opened Event Viewer.';
  }

  // Terminal
  if (q.includes('terminal') || q.includes('cmd') || q.includes('ترمینال')) {
    wm.open('terminal');
    return isFa ? 'Windows Terminal باز شد.' : 'Opened Windows Terminal.';
  }

  // Explorer
  if (q.includes('explorer') || q.includes('files') || q.includes('gallery') || q.includes('فایل')) {
    wm.open('explorer', { folderId: VFS_IDS.computer });
    return isFa ? 'File Explorer باز شد.' : 'Opened File Explorer.';
  }

  // Settings
  if (q.includes('setting') || q.includes('تنظیمات')) {
    wm.open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
    return isFa ? 'تنظیمات ویندوز ۱۱ باز شد.' : 'Opened Windows 11 Settings.';
  }

  // Quest Progress
  if (q.includes('quest') || q.includes('progress') || q.includes('ماموریت') || q.includes('مأموریت') || q.includes('پیشرفت')) {
    openQuestsPassport();
    return isFa
      ? `پیشرفت مأموریت‌های شما: ${questDone} از ${questTotal} تکمیل شده است.`
      : `Live Quest Progress: ${questDone}/${questTotal} completed. Opened Quests Passport.`;
  }

  return isFa
    ? `می‌توانم تم تیره/روشن، نور شب، رنگ تاکیدی، Snipping Tool، Chess Titans، امنیت ویندوز، گزارش مأموریت‌ها (${questDone}/${questTotal}) یا سفر به نسل‌های دیگر (مثل XP یا 98) را اجرا کنم.`
    : `I can toggle Dark/Light mode, Night light, cycle Accent color, open Snipping Tool, Chess Titans, Security Scan, Quests (${questDone}/${questTotal}), or time-travel to eras like XP or Win 7.`;
}

export const Win11CopilotPanel: React.FC<{ dockClearance?: number }> = ({ dockClearance = 0 }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [win11Variant] = useEraSetting('11', 'ThemeVariant', 'Light');
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typingId, setTypingId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: isFa
        ? 'سلام! من دستیار موزه ویندوز هستم. می‌توانید از دکمه‌های سریع زیر استفاده کنید یا فرمان خود را بنویسید.'
        : 'Hi! I am Museum Copilot. Pick a quick action below or ask me to change settings, launch apps, or time-travel.',
    },
  ]);

  const quests = useQuestsStore();
  const questDone = Object.keys(quests.completed).length;
  const typingTimerRef = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const clearTyping = () => {
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (era !== '11') {
      clearTyping();
      setTypingId(null);
      setOpen(false);
    }
  }, [era]);

  useEffect(() => {
    const onToggle = (ev: Event) => {
      if (useSystem.getState().era !== '11') return;
      const force = (ev as CustomEvent<{ force?: boolean }>).detail?.force;
      setOpen((prev) => (typeof force === 'boolean' ? force : !prev));
    };
    window.addEventListener(WIN11_COPILOT_EVENT, onToggle);
    return () => {
      clearTyping();
      window.removeEventListener(WIN11_COPILOT_EVENT, onToggle);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        clearTyping();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  if (!open || era !== '11' || typeof document === 'undefined' || !document.body) return null;

  const isDark = win11Variant === 'Dark';

  const sendPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    clearTyping();
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const replyText = executeCopilotCommand(trimmed, isFa);
    const botId = `a-${Date.now() + 1}`;
    setInput('');
    setTypingId(botId);
    setMessages((prev) => [...prev.slice(-14), userMsg]);
    typingTimerRef.current = window.setTimeout(() => {
      typingTimerRef.current = null;
      setTypingId(null);
      setMessages((prev) => [...prev, { id: botId, role: 'assistant', text: replyText }]);
      playCopilotChime();
    }, 240);
  };

  const quickChips = [
    { id: 'dark', label: isFa ? 'تغییر تم تیره/روشن' : 'Toggle Dark/Light', cmd: 'Toggle theme' },
    { id: 'night', label: isFa ? 'نور شب' : 'Night light', cmd: 'Toggle night light' },
    { id: 'accent', label: isFa ? 'رنگ تاکیدی' : 'Cycle Accent', cmd: 'Change accent color' },
    { id: 'snip', label: isFa ? 'Snipping Tool' : 'Snipping Tool', cmd: 'Open snipping tool' },
    { id: 'chess', label: isFa ? 'Chess Titans' : 'Chess Titans', cmd: 'Launch chess' },
    { id: 'scan', label: isFa ? 'اسکن امنیتی' : 'Security Scan', cmd: 'Run security scan' },
    { id: 'quests', label: isFa ? `مأموریت‌ها (${questDone}/${QUEST_DEFINITIONS.length})` : `Quests (${questDone}/${QUEST_DEFINITIONS.length})`, cmd: 'Show quest progress' },
    { id: 'xp', label: isFa ? 'سفر به XP' : 'Travel to XP', cmd: 'Go to Windows XP' },
  ];

  const panel = (
    <aside
      data-testid="win11-copilot-panel"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed right-2.5 w-[356px] max-w-[calc(100vw-20px)] rounded-2xl border shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl flex flex-col overflow-hidden text-xs select-none"
      style={{
        top: Math.max(12, dockClearance + 8),
        bottom: 58,
        zIndex: Z_LAYERS.flyout + 22,
        background: isDark ? 'rgba(28,31,42,0.92)' : 'rgba(244,247,252,0.94)',
        color: isDark ? '#F1F5F9' : '#0F172A',
        borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)',
        fontFamily: isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI Variable", "Segoe UI", sans-serif',
      }}
    >
      <div className="px-4 py-3 border-b border-current/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <CopilotRibbonSvg size={20} />
          <div>
            <div className="text-[13px] font-semibold leading-tight">
              {isFa ? 'کوپایلت موزه' : 'Museum Copilot'}
            </div>
            <div className="text-[10px] opacity-65">
              {isFa ? 'دستیار هوشمند ویندوز ۱۱ (Alt+C)' : 'Windows 11 Assistant · Alt+C'}
            </div>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close Copilot"
          onClick={() => setOpen(false)}
          className="w-7 h-7 rounded-lg hover:bg-current/12 flex items-center justify-center cursor-pointer"
        >
          <svg width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M2 2l8 8M10 2L2 10" />
          </svg>
        </button>
      </div>

      <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[90%] px-3 py-2 rounded-2xl leading-relaxed ${
              m.role === 'user'
                ? 'ms-auto bg-[#0067C0] text-white'
                : isDark
                  ? 'me-auto bg-white/10 text-slate-100'
                  : 'me-auto bg-white border border-black/8 text-slate-900'
            }`}
          >
            {m.text}
          </div>
        ))}
        {typingId && (
          <div className="me-auto px-3 py-2 rounded-2xl bg-current/10 text-[11px] opacity-75">
            {isFa ? 'در حال انجام...' : 'Running...'}
          </div>
        )}
      </div>

      <div className="px-3 pb-2.5 flex flex-wrap gap-1.5 shrink-0">
        {quickChips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            data-testid={`copilot-chip-${chip.id}`}
            onClick={() => sendPrompt(chip.cmd)}
            className={`px-2.5 py-1 rounded-full text-[10.5px] font-medium border cursor-pointer transition-colors ${
              isDark
                ? 'bg-white/[0.06] hover:bg-sky-500/25 border-white/15'
                : 'bg-white hover:bg-sky-50 border-black/12'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="p-3 pt-1 border-t border-current/10 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          data-testid="win11-copilot-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isFa ? 'مثلاً: حالت تیره، نور شب یا XP...' : 'Ask to toggle theme, open app, or travel...'}
          className={`flex-1 px-3 py-2 rounded-xl border outline-none text-xs select-text ${
            isDark
              ? 'bg-white/10 border-white/15 text-white placeholder:text-slate-400'
              : 'bg-white border-black/15 text-slate-900 placeholder:text-slate-500'
          }`}
        />
        <button
          type="submit"
          data-testid="win11-copilot-send"
          aria-label="Send"
          className="w-9 h-9 rounded-xl bg-[#0067C0] hover:brightness-110 text-white flex items-center justify-center cursor-pointer shrink-0"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M2 8l12-5-4.5 11-2-4.5L2 8z" strokeLinejoin="round" />
          </svg>
        </button>
      </form>
    </aside>
  );

  return createPortal(panel, document.body);
};

/** Compact touch preview inside MobileMuseumCompanion -> Modern Era Studio */
export const Win11CopilotCompactPreview: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const { settings, update } = useSystemSettings();
  const [darkMode, setDarkMode] = useSimSetting<number>('DarkMode', 0);
  const [, setNightLight] = useSimSetting<number>('NightLight', 0);
  const [reply, setReply] = useState(
    isFa ? 'یک فرمان سریع لمس کنید تا روی سیستم اعمال شود.' : 'Tap any quick action to update the live OS.',
  );
  const quests = useQuestsStore();
  const done = Object.keys(quests.completed).length;

  return (
    <div dir={isFa ? 'rtl' : 'ltr'} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 text-white text-xs">
      <div className="p-3 rounded-2xl bg-gradient-to-br from-sky-500/20 via-indigo-500/15 to-fuchsia-500/20 border border-white/15 flex items-center gap-2.5">
        <CopilotRibbonSvg size={24} />
        <div className="min-w-0">
          <div className="font-bold text-sm">{isFa ? 'کوپایلت و تنظیمات سریع' : 'Copilot & Quick Settings'}</div>
          <div className="text-[10.5px] text-slate-300">
            {isFa ? `مأموریت‌های تکمیل‌شده: ${done}/${QUEST_DEFINITIONS.length}` : `Quests completed: ${done}/${QUEST_DEFINITIONS.length}`}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            const next = !settings.wifiEnabled;
            update({ wifiEnabled: next });
            setReply(next ? 'Wi-Fi turned ON.' : 'Wi-Fi turned OFF.');
          }}
          className={`min-h-[44px] px-3 rounded-xl border font-semibold cursor-pointer ${
            settings.wifiEnabled ? 'bg-[#0067C0] border-sky-300/60' : 'bg-white/5 border-white/15'
          }`}
        >
          Wi-Fi: {settings.wifiEnabled ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          onClick={() => {
            const next = !settings.nightLightEnabled;
            update({ nightLightEnabled: next });
            setNightLight(next ? 1 : 0);
            setReply(next ? 'Night light turned ON.' : 'Night light turned OFF.');
          }}
          className={`min-h-[44px] px-3 rounded-xl border font-semibold cursor-pointer ${
            settings.nightLightEnabled ? 'bg-amber-600 border-amber-300/60' : 'bg-white/5 border-white/15'
          }`}
        >
          {isFa ? 'نور شب' : 'Night light'}: {settings.nightLightEnabled ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          onClick={() => {
            const next = darkMode === 1 ? 0 : 1;
            setDarkMode(next);
            setReply(next === 1 ? 'Dark mode enabled.' : 'Light mode enabled.');
          }}
          className="min-h-[44px] px-3 rounded-xl border bg-white/8 border-white/15 font-semibold cursor-pointer"
        >
          {darkMode === 1 ? (isFa ? 'حالت تیره' : 'Dark Mode') : isFa ? 'حالت روشن' : 'Light Mode'}
        </button>
        <button
          type="button"
          onClick={() => {
            const next = !settings.energySaver;
            update({ energySaver: next });
            setReply(next ? 'Energy saver turned ON.' : 'Energy saver turned OFF.');
          }}
          className={`min-h-[44px] px-3 rounded-xl border font-semibold cursor-pointer ${
            settings.energySaver ? 'bg-emerald-600 border-emerald-300/60' : 'bg-white/5 border-white/15'
          }`}
        >
          {isFa ? 'ذخیره انرژی' : 'Saver'}: {settings.energySaver ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10 text-[11px] text-slate-200 leading-relaxed">
        {reply}
      </div>
    </div>
  );
};
