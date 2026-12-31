/**
 * Phase 5D-3: Live Event-Driven `Time-Traveler Quests` & Unlockable Collector Wallpapers Store
 * - Persists in localStorage (`win_sim_quests_v1`) with cached immutable snapshot for
 *   safe `useSyncExternalStore` usage.
 * - 16 authentic missions across 4 tiers (`explorer`, `engineer`, `creator`, `champion`).
 * - 3 genuine unlockable bespoke SVG Collector Wallpapers (unlocked at 4, 8, and 12 quests).
 * - Leaf-level store (no circular imports with `vfsStore.ts`). Zero Unicode emojis.
 */
import { useSyncExternalStore } from 'react';
import { SIM_REG_PATH, getValue as getKernelValue, useRegistry } from '../kernel/registry';
import type { EraId } from '../kernel/types';
import { emitOsNotification } from './EraNotificationToast';
import { getLiveAudioMix } from './systemSettingsStore';

export type QuestTierId = 'explorer' | 'engineer' | 'creator' | 'champion';

export type QuestId =
  | 'q-era-hopper'
  | 'q-time-file'
  | 'q-lock-screen'
  | 'q-web-traveler'
  | 'q-run-bat'
  | 'q-regedit-live'
  | 'q-zip-master'
  | 'q-defrag-run'
  | 'q-paint-wallpaper'
  | 'q-sound-dsp'
  | 'q-winamp-dj'
  | 'q-wordpad-rtf'
  | 'q-messenger-buzz'
  | 'q-solitaire-cascade'
  | 'q-skifree-run'
  | 'q-minesweeper-play';

export interface QuestDefinition {
  id: QuestId;
  tier: QuestTierId;
  titleEn: string;
  titleFa: string;
  descEn: string;
  descFa: string;
  launchKey: string;
}

export interface CollectorWallpaperDef {
  id: 'golden-bliss-sunset' | 'retro-vapor-grid' | 'cyber-obsidian';
  requiredQuests: number;
  titleEn: string;
  titleFa: string;
  svgDataUrl: string;
}

export interface QuestsSnapshot {
  completed: Record<string, number>; // questId -> epoch ms
  visitedEras: string[];
  activeCollectorWallpaper: string | null;
}

export const QUESTS_STORAGE_KEY = 'win_sim_quests_v1';

export const QUEST_TIERS: Array<{ id: QuestTierId; labelEn: string; labelFa: string; color: string }> = [
  { id: 'explorer', labelEn: 'Time Explorer', labelFa: 'کاوشگر زمان', color: '#38BDF8' },
  { id: 'engineer', labelEn: 'System Engineer', labelFa: 'مهندس سیستم', color: '#A78BFA' },
  { id: 'creator', labelEn: 'Digital Creator', labelFa: 'خالق دیجیتال', color: '#FB923C' },
  { id: 'champion', labelEn: 'Retro Champion', labelFa: 'قهرمان رترو', color: '#34D399' },
];

export const QUEST_DEFINITIONS: QuestDefinition[] = [
  // Tier 1: Time Explorer
  {
    id: 'q-era-hopper',
    tier: 'explorer',
    titleEn: 'Era Hopper',
    titleFa: 'سفر میان ۴ نسل ویندوز',
    descEn: 'Visit 4 or more different Windows generations.',
    descFa: 'حداقل از ۴ نسل مختلف ویندوز بازدید کنید.',
    launchKey: 'explorer',
  },
  {
    id: 'q-time-file',
    tier: 'explorer',
    titleEn: 'Time-Travel File Continuity',
    titleFa: 'جابه‌جایی فایل در زمان',
    descEn: 'Read or edit a shared VFS file across eras.',
    descFa: 'یک فایل مشترک VFS را بین نسل‌ها باز یا ویرایش کنید.',
    launchKey: 'explorer',
  },
  {
    id: 'q-lock-screen',
    tier: 'explorer',
    titleEn: 'Security First',
    titleFa: 'قفل صفحه سیستم',
    descEn: 'Activate the era-authentic Lock Screen (Alt+L).',
    descFa: 'صفحه قفل اصیل سیستم (Alt+L) را فعال کنید.',
    launchKey: 'lock',
  },
  {
    id: 'q-web-traveler',
    tier: 'explorer',
    titleEn: 'Web Time Traveler',
    titleFa: 'گردشگر وب تاریخی',
    descEn: 'Open any historic website in the Era Browser.',
    descFa: 'یکی از سایت‌های تاریخی را در مرورگر باز کنید.',
    launchKey: 'browser',
  },

  // Tier 2: System Engineer
  {
    id: 'q-run-bat',
    tier: 'engineer',
    titleEn: 'Batch Scripter',
    titleFa: 'اجرای اسکریپت BAT',
    descEn: 'Execute a real .bat or .cmd script in Terminal.',
    descFa: 'یک فایل اسکریپت واقعی .bat یا .cmd را در ترمینال اجرا کنید.',
    launchKey: 'terminal',
  },
  {
    id: 'q-regedit-live',
    tier: 'engineer',
    titleEn: 'Live Registry Surgeon',
    titleFa: 'جراح رجیستری زنده',
    descEn: 'Modify a LIVE OS-bound key in Registry Editor.',
    descFa: 'یکی از کلیدهای زنده سیستم (LIVE OS) را در RegEdit تغییر دهید.',
    launchKey: 'regedit',
  },
  {
    id: 'q-zip-master',
    tier: 'engineer',
    titleEn: 'Archive Master (.ZIP)',
    titleFa: 'استاد آرشیو ZIP',
    descEn: 'Compress, test, or extract a real .zip archive.',
    descFa: 'یک آرشیو واقعی .zip را فشرده، تست یا استخراج کنید.',
    launchKey: 'archive',
  },
  {
    id: 'q-defrag-run',
    tier: 'engineer',
    titleEn: 'Cluster Zen',
    titleFa: 'آرامش کلاسترها',
    descEn: 'Open and inspect Disk Defragmenter / Optimize Drives.',
    descFa: 'ابزار یکپارچه‌ساز دیسک (Defrag) را باز کنید.',
    launchKey: 'defrag',
  },

  // Tier 3: Digital Creator
  {
    id: 'q-paint-wallpaper',
    tier: 'creator',
    titleEn: 'Desktop Artist',
    titleFa: 'هنرمند دسکتاپ',
    descEn: 'Set a custom artwork or photo as your Wallpaper.',
    descFa: 'یک اثر یا تصویر دلخواه را به‌عنوان تصویر زمینه تنظیم کنید.',
    launchKey: 'paint',
  },
  {
    id: 'q-sound-dsp',
    tier: 'creator',
    titleEn: 'Studio Sound DSP',
    titleFa: 'پردازشگر صدا',
    descEn: 'Apply Reverse, Echo, or Speed DSP in Sound Recorder.',
    descFa: 'افکت Reverse یا Echo را در ضبط صدا اعمال کنید.',
    launchKey: 'soundrecorder',
  },
  {
    id: 'q-winamp-dj',
    tier: 'creator',
    titleEn: 'Late-Night DJ',
    titleFa: 'دی‌جی وین‌امپ',
    descEn: 'Launch Winamp 2.91 and explore the 10-band EQ.',
    descFa: 'برنامه Winamp 2.91 را باز و موسیقی پخش کنید.',
    launchKey: 'winamp',
  },
  {
    id: 'q-wordpad-rtf',
    tier: 'creator',
    titleEn: 'Rich-Text Publisher',
    titleFa: 'نویسنده وردپد',
    descEn: 'Open or save a formatted .rtf document in WordPad.',
    descFa: 'یک سند قالب‌بندی‌شده .rtf را در WordPad ذخیره کنید.',
    launchKey: 'wordpad',
  },

  // Tier 4: Retro Champion
  {
    id: 'q-messenger-buzz',
    tier: 'champion',
    titleEn: 'Nudge Legend (BUZZ!!!)',
    titleFa: 'افسانه BUZZ',
    descEn: 'Send a physical window-shake BUZZ in Classic Messenger.',
    descFa: 'یک BUZZ لرزاننده در مسنجر کلاسیک ۲۰۰۵ ارسال کنید.',
    launchKey: 'messenger',
  },
  {
    id: 'q-solitaire-cascade',
    tier: 'champion',
    titleEn: 'Card Cascade Ace',
    titleFa: 'استاد آبشار کارت‌ها',
    descEn: 'Trigger the 60fps Victory Cascade or win Solitaire.',
    descFa: 'سولیتر را ببرید یا آبشار کارت پیروزی ۶۰fps را ببینید.',
    launchKey: 'solitaire',
  },
  {
    id: 'q-skifree-run',
    tier: 'champion',
    titleEn: 'Snow Monster Encounter',
    titleFa: 'دیدار با هیولای یتی',
    descEn: 'Complete a SkiFree run or escape the 2000m Yeti.',
    descFa: 'یک دور SkiFree را به پایان برسانید یا از یتی فرار کنید.',
    launchKey: 'skifree',
  },
  {
    id: 'q-minesweeper-play',
    tier: 'champion',
    titleEn: 'Minefield Strategist',
    titleFa: 'استراتژیست مین‌روب',
    descEn: 'Win a game of 9-era Minesweeper.',
    descFa: 'یک بازی مین‌روب ۹ نسل را با پیروزی تمام کنید.',
    launchKey: 'minesweeper',
  },
];

function svgUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const COLLECTOR_WALLPAPERS: CollectorWallpaperDef[] = [
  {
    id: 'golden-bliss-sunset',
    requiredQuests: 4,
    titleEn: 'Golden Bliss Sunset',
    titleFa: 'غروب طلایی بلیس',
    svgDataUrl: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#312E81"/>
          <stop offset="35%" stop-color="#C2410C"/>
          <stop offset="68%" stop-color="#F59E0B"/>
          <stop offset="100%" stop-color="#FEF3C7"/>
        </linearGradient>
        <radialGradient id="sun" cx="62%" cy="48%" r="22%">
          <stop offset="0%" stop-color="#FFFBEB"/>
          <stop offset="40%" stop-color="#FDE047"/>
          <stop offset="100%" stop-color="#F97316" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="h1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#A3E635"/>
          <stop offset="50%" stop-color="#4D7C0F"/>
          <stop offset="100%" stop-color="#1A2E05"/>
        </linearGradient>
        <linearGradient id="h2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#65A30D"/>
          <stop offset="100%" stop-color="#14532D"/>
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#sky)"/>
      <circle cx="1190" cy="510" r="390" fill="url(#sun)"/>
      <path d="M0 640 C420 430 980 710 1480 510 C1700 430 1830 490 1920 540 L1920 1080 L0 1080 Z" fill="url(#h1)"/>
      <path d="M0 740 C560 560 1120 840 1920 620 L1920 1080 L0 1080 Z" fill="url(#h2)"/>
    </svg>`),
  },
  {
    id: 'retro-vapor-grid',
    requiredQuests: 8,
    titleEn: 'Retro Vapor Grid 1995',
    titleFa: 'شبکه رترو ۱۹۹۵',
    svgDataUrl: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="none">
      <defs>
        <linearGradient id="vsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#090420"/>
          <stop offset="58%" stop-color="#3B0764"/>
          <stop offset="100%" stop-color="#BE185D"/>
        </linearGradient>
        <linearGradient id="vsun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FEF08A"/>
          <stop offset="55%" stop-color="#F97316"/>
          <stop offset="100%" stop-color="#EC4899"/>
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#vsky)"/>
      <circle cx="960" cy="480" r="220" fill="url(#vsun)"/>
      <rect y="580" width="1920" height="500" fill="#0B0628"/>
      <g stroke="#22D3EE" stroke-width="2" opacity="0.68">
        <line x1="0" y1="600" x2="1920" y2="600"/>
        <line x1="0" y1="640" x2="1920" y2="640"/>
        <line x1="0" y1="700" x2="1920" y2="700"/>
        <line x1="0" y1="790" x2="1920" y2="790"/>
        <line x1="0" y1="920" x2="1920" y2="920"/>
        <line x1="960" y1="580" x2="0" y2="960"/>
        <line x1="960" y1="580" x2="320" y2="1080"/>
        <line x1="960" y1="580" x2="640" y2="1080"/>
        <line x1="960" y1="580" x2="960" y2="1080"/>
        <line x1="960" y1="580" x2="1280" y2="1080"/>
        <line x1="960" y1="580" x2="1600" y2="1080"/>
        <line x1="960" y1="580" x2="1920" y2="960"/>
      </g>
      <line x1="0" y1="580" x2="1920" y2="580" stroke="#F472B6" stroke-width="4"/>
    </svg>`),
  },
  {
    id: 'cyber-obsidian',
    requiredQuests: 12,
    titleEn: 'Obsidian Glass Prism',
    titleFa: 'منشور شیشه‌ای ابسیدین',
    svgDataUrl: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="none">
      <defs>
        <radialGradient id="ob" cx="50%" cy="46%" r="72%">
          <stop offset="0%" stop-color="#1E3A8A"/>
          <stop offset="48%" stop-color="#0B1120"/>
          <stop offset="100%" stop-color="#020617"/>
        </radialGradient>
        <linearGradient id="pA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.88"/>
          <stop offset="50%" stop-color="#6366F1" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#0F172A" stop-opacity="0.35"/>
        </linearGradient>
        <linearGradient id="pB" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#A78BFA" stop-opacity="0.82"/>
          <stop offset="100%" stop-color="#0EA5E9" stop-opacity="0.25"/>
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#ob)"/>
      <g transform="translate(960 540)">
        <polygon points="0,-340 280,160 -280,160" fill="url(#pA)" stroke="#93C5FD" stroke-opacity="0.55" stroke-width="2"/>
        <polygon points="0,-240 420,260 -160,260" fill="url(#pB)" stroke="#C4B5FD" stroke-opacity="0.4" stroke-width="1.5"/>
        <circle cx="0" cy="10" r="190" fill="#38BDF8" opacity="0.14"/>
      </g>
    </svg>`),
  },
];

let cachedSnapshot: QuestsSnapshot | null = null;
const subscribers = new Set<() => void>();

export function getQuestsSnapshot(): QuestsSnapshot {
  if (cachedSnapshot) return cachedSnapshot;
  try {
    const raw = localStorage.getItem(QUESTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<QuestsSnapshot>;
      cachedSnapshot = {
        completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
        visitedEras: Array.isArray(parsed.visitedEras) ? parsed.visitedEras : [],
        activeCollectorWallpaper:
          typeof parsed.activeCollectorWallpaper === 'string'
            ? parsed.activeCollectorWallpaper
            : null,
      };
      return cachedSnapshot;
    }
  } catch {
    /* ignore storage error */
  }
  cachedSnapshot = {
    completed: {},
    visitedEras: [],
    activeCollectorWallpaper: null,
  };
  return cachedSnapshot;
}

function persist(next: QuestsSnapshot): void {
  cachedSnapshot = next;
  try {
    localStorage.setItem(QUESTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota errors */
  }
  subscribers.forEach((cb) => cb());
}

function subscribe(cb: () => void): () => void {
  subscribers.add(cb);
  return () => {
    subscribers.delete(cb);
  };
}

export function useQuestsStore(): QuestsSnapshot {
  return useSyncExternalStore(subscribe, getQuestsSnapshot, getQuestsSnapshot);
}

function playQuestFanfare(): void {
  if (typeof window === 'undefined') return;
  try {
    const muted = Number(getKernelValue(useRegistry.getState().tree, SIM_REG_PATH, 'Muted')?.data) === 1;
    const mix = getLiveAudioMix();
    if (muted || !mix.systemSoundsEnabled) return;
    const vol = Math.max(0.01, mix.master * mix.system * 0.08);
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + idx * 0.08;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
    window.setTimeout(() => void ctx.close().catch(() => {}), 900);
  } catch {
    /* ignore audio errors */
  }
}

export function completeQuest(id: QuestId): boolean {
  const cur = getQuestsSnapshot();
  if (cur.completed[id]) return false;
  const def = QUEST_DEFINITIONS.find((q) => q.id === id);
  if (!def) return false;

  const prevCount = Object.keys(cur.completed).length;
  const nextCompleted = { ...cur.completed, [id]: Date.now() };
  const nextCount = Object.keys(nextCompleted).length;
  persist({ ...cur, completed: nextCompleted });

  playQuestFanfare();
  emitOsNotification({
    title: `Quest Complete (${nextCount}/${QUEST_DEFINITIONS.length}): ${def.titleEn}`,
    body: def.titleFa,
    appName: 'Time-Traveler Quests',
    iconKind: 'system',
  });

  const unlockedNow = COLLECTOR_WALLPAPERS.find(
    (wp) => prevCount < wp.requiredQuests && nextCount >= wp.requiredQuests,
  );
  if (unlockedNow) {
    emitOsNotification({
      title: `Collector Wallpaper Unlocked: ${unlockedNow.titleEn}`,
      body: `Open Quests & Passport to apply "${unlockedNow.titleFa}".`,
      appName: 'Museum Rewards',
      iconKind: 'system',
    });
  }
  return true;
}

export function recordEraVisitForQuest(era: EraId): void {
  const cur = getQuestsSnapshot();
  if (cur.visitedEras.includes(era)) return;
  const nextEras = [...cur.visitedEras, era];
  persist({ ...cur, visitedEras: nextEras });
  if (nextEras.length >= 4) {
    completeQuest('q-era-hopper');
  }
}

export function setActiveCollectorWallpaperId(id: string | null): void {
  const cur = getQuestsSnapshot();
  persist({ ...cur, activeCollectorWallpaper: id });
}

export function resetAllQuests(): void {
  persist({ completed: {}, visitedEras: [], activeCollectorWallpaper: null });
}
