/**
 * Phase 6B-3: Master 60-Second, 10-Act Cinematic Storyboard & Interpolation Helpers
 * - Official title: "Windows Museum · Collector's Edition" / "موزه ویندوز · نسخه کلکسیونی".
 * - Dedicated act for every single one of the 9 Windows eras (Win 1.0 -> Win 11) + Grand Finale.
 * - Exact historical year locking inside every act; 1.35s Dimensional Warp Portal Breakthrough.
 * - Zero Unicode emojis, zero raw dingbats, zero raw URLs, zero legacy version strings.
 */

export const TOTAL_INTRO_DURATION = 60.0;
export const DISSOLVE_DURATION = 1.35;
export const SKIP_WARP_DURATION = 0.45;
export const ACT_CROSSFADE_SEC = 0.68;
export const INTRO_WATCHED_KEY = 'wes.introWatchedV2_7act';
export const ACT_TRANSITION_TIMES = [5.5, 11.0, 17.0, 23.5, 29.5, 35.5, 41.0, 46.5, 53.0] as const;

export interface IntroActDef {
  id: string;
  index: number;
  startSec: number;
  endSec: number;
  yearStart: number;
  yearEnd: number;
  yearBadgeEn: string;
  yearBadgeFa: string;
  chapterShortEn: string;
  chapterShortFa: string;
  eraLabelEn: string;
  eraLabelFa: string;
  titleEn: string;
  titleFa: string;
  captionEn: string;
  captionFa: string;
  milestoneEn: string;
  milestoneFa: string;
  accentHex: string;
  secondaryHex: string;
}

export const INTRO_ACTS: readonly IntroActDef[] = [
  {
    id: 'act-1985',
    index: 0,
    startSec: 0.0,
    endSec: 5.5,
    yearStart: 1985,
    yearEnd: 1985,
    yearBadgeEn: 'NOV 20, 1985',
    yearBadgeFa: '۲۰ نوامبر ۱۹۸۵',
    chapterShortEn: '1.0',
    chapterShortFa: '۱.۰',
    eraLabelEn: 'Windows 1.0',
    eraLabelFa: 'ویندوز ۱.۰',
    titleEn: 'The Phosphor Spark',
    titleFa: 'جرقه فسفری',
    captionEn: 'From a blinking DOS prompt, tiled windows, Reversi discs, and analog clock hands sparked a new era.',
    captionFa: 'از یک خط فرمان چشمک‌زن، نخستین پنجره‌های کاشی‌چین، Reversi و ساعت عقربه‌ای عصر تازه‌ای را روشن کردند.',
    milestoneEn: 'MS-DOS Executive · Reversi 1985 · CLOCK.EXE · 800Hz POST',
    milestoneFa: 'MS-DOS Executive · Reversi 1985 · CLOCK.EXE · بوق ۸۰۰ هرتز',
    accentHex: '#22D3EE',
    secondaryHex: '#10B981',
  },
  {
    id: 'act-1992',
    index: 1,
    startSec: 5.5,
    endSec: 11.0,
    yearStart: 1992,
    yearEnd: 1992,
    yearBadgeEn: '1992',
    yearBadgeFa: '۱۹۹۲',
    chapterShortEn: '3.1',
    chapterShortFa: '۳.۱',
    eraLabelEn: 'Windows 3.1',
    eraLabelFa: 'ویندوز ۳.۱',
    titleEn: 'The 16-Bit Awakening',
    titleFa: 'بیداری شانزده‌بیتی',
    captionEn: 'Program Manager frames, Minesweeper, Solitaire, and flying windows took flight.',
    captionFa: 'پنجره‌های Program Manager، صفحه Minesweeper، ورق‌های Solitaire و پنجره‌های پرنده دسکتاپ را فتح کردند.',
    milestoneEn: 'Program Manager · Minesweeper · Solitaire · Flying Windows',
    milestoneFa: 'Program Manager · Minesweeper · Solitaire · پنجره‌های پرنده',
    accentHex: '#2DD4BF',
    secondaryHex: '#60A5FA',
  },
  {
    id: 'act-1995',
    index: 2,
    startSec: 11.0,
    endSec: 17.0,
    yearStart: 1995,
    yearEnd: 1998,
    yearBadgeEn: '1995–1998',
    yearBadgeFa: '۱۹۹۵ تا ۱۹۹۸',
    chapterShortEn: '95/98',
    chapterShortFa: '۹۵/۹۸',
    eraLabelEn: 'Windows 95 / 98 SE',
    eraLabelFa: 'ویندوز ۹۵ / ۹۸ SE',
    titleEn: 'The Start Revolution',
    titleFa: 'انقلاب دکمه Start',
    captionEn: 'One Start button unlocked 3D storage pies, late-night Winamp decks, ICQ pings, and Hover! runs.',
    captionFa: 'یک دکمه Start دنیای نمودار سه‌بعدی درایوها، Winamp شبانه، صدای ICQ و بازی Hover! را گشود.',
    milestoneEn: 'Start · 3D Storage Pie · Winamp 2.91 · ICQ 98b · Hover! · Defrag',
    milestoneFa: 'Start · نمودار درایو · Winamp 2.91 · ICQ 98b · Hover! · Defrag',
    accentHex: '#3B82F6',
    secondaryHex: '#FACC15',
  },
  {
    id: 'act-2001',
    index: 3,
    startSec: 17.0,
    endSec: 23.5,
    yearStart: 2001,
    yearEnd: 2001,
    yearBadgeEn: '2001',
    yearBadgeFa: '۲۰۰۱',
    chapterShortEn: 'XP',
    chapterShortFa: 'XP',
    eraLabelEn: 'Windows XP',
    eraLabelFa: 'ویندوز XP',
    titleEn: 'The Golden Horizon',
    titleFa: 'افق طلایی و آبی',
    captionEn: 'Sunlit Bliss hills welcomed talking Rover, neon Space Pinball, WMP 10 orbs, and Yahoo! nights.',
    captionFa: 'تپه‌های آفتابی Bliss میزبان Rover سخنگو، پین‌بال فضایی نئونی، WMP 10 و شب‌های Yahoo! شدند.',
    milestoneEn: 'Bliss Hills · Talking Rover · 3D Space Pinball · WMP 10 · Yahoo! 7.0',
    milestoneFa: 'تپه‌های Bliss · همراه Rover · پین‌بال فضایی · WMP 10 · Yahoo! 7.0',
    accentHex: '#38BDF8',
    secondaryHex: '#4ADE80',
  },
  {
    id: 'act-2007',
    index: 4,
    startSec: 23.5,
    endSec: 29.5,
    yearStart: 2007,
    yearEnd: 2007,
    yearBadgeEn: '2007',
    yearBadgeFa: '۲۰۰۷',
    chapterShortEn: 'Vista',
    chapterShortFa: 'ویستا',
    eraLabelEn: 'Windows Vista',
    eraLabelFa: 'ویندوز ویستا',
    titleEn: 'The Aurora Crystal',
    titleFa: 'کریستال شفق آئورورا',
    captionEn: 'Emerald aurora silk curtains illuminated Flip 3D glass, Tinker puzzles, Chess Titans, and floating bubbles.',
    captionFa: 'پرده‌های شفق زمردی، پنجره‌های شیشه‌ای Flip 3D، بازی Tinker، Chess Titans و حباب‌های درخشان را روشن کردند.',
    milestoneEn: 'DreamScene Aurora · Microsoft Tinker · Chess Titans · Flip 3D · Bubbles',
    milestoneFa: 'شفق DreamScene · بازی Tinker · Chess Titans · Flip 3D · حباب‌ها',
    accentHex: '#2DD4BF',
    secondaryHex: '#10B981',
  },
  {
    id: 'act-2009',
    index: 5,
    startSec: 29.5,
    endSec: 35.5,
    yearStart: 2009,
    yearEnd: 2009,
    yearBadgeEn: '2009',
    yearBadgeFa: '۲۰۰۹',
    chapterShortEn: '7',
    chapterShortFa: '۷',
    eraLabelEn: 'Windows 7',
    eraLabelFa: 'ویندوز ۷',
    titleEn: 'Sapphire Harmony',
    titleFa: 'هارمونی یاقوتی',
    captionEn: 'Radiant sapphire caustics framed Aero Snap, Purble Place cakes, Mahjong tiles, and MSN whispers.',
    captionFa: 'موج‌های نور یاقوتی کنار Aero Snap، شیرینی‌های Purble Place، کاشی‌های Mahjong و MSN درخشیدند.',
    milestoneEn: 'Harmony Caustics · Aero Snap · Purble Place · Mahjong · MSN 2009',
    milestoneFa: 'نور Harmony · Aero Snap · Purble Place · Mahjong · MSN 2009',
    accentHex: '#38BDF8',
    secondaryHex: '#818CF8',
  },
  {
    id: 'act-2012',
    index: 6,
    startSec: 35.5,
    endSec: 41.0,
    yearStart: 2012,
    yearEnd: 2013,
    yearBadgeEn: '2012–2013',
    yearBadgeFa: '۲۰۱۲ تا ۲۰۱۳',
    chapterShortEn: '8.1',
    chapterShortFa: '۸.۱',
    eraLabelEn: 'Windows 8 & 8.1',
    eraLabelFa: 'ویندوز ۸ و ۸.۱',
    titleEn: 'The Kinetic Grid',
    titleFa: 'شبکه کینتیک مترو',
    captionEn: 'Razor-sharp 0px Live Tiles flipped in rhythmic waves beside the sweeping Charms Bar and Skype calls.',
    captionFa: 'کاشی‌های زنده ۰ پیکسل در موج‌های موزون کنار نوار Charms و تماس‌های Skype می‌چرخیدند.',
    milestoneEn: '3D Metro Live Tiles · Charms Bar · Skype · IE11 Touch',
    milestoneFa: 'کاشی‌های Metro سه‌بعدی · نوار Charms · Skype · IE11 لمسی',
    accentHex: '#00ADEF',
    secondaryHex: '#A855F7',
  },
  {
    id: 'act-2015',
    index: 7,
    startSec: 41.0,
    endSec: 46.5,
    yearStart: 2015,
    yearEnd: 2015,
    yearBadgeEn: '2015',
    yearBadgeFa: '۲۰۱۵',
    chapterShortEn: '10',
    chapterShortFa: '۱۰',
    eraLabelEn: 'Windows 10',
    eraLabelFa: 'ویندوز ۱۰',
    titleEn: 'Volumetric Horizon',
    titleFa: 'پرتوهای افق',
    captionEn: 'Hero light shafts swept through Acrylic Terminals, layered Virtual Desktops, and live Defender shields.',
    captionFa: 'پرتوهای حجمی Hero بر ترمینال Acrylic، دسکتاپ‌های مجازی و سپر زنده Defender تابیدند.',
    milestoneEn: 'Hero Light Shafts · Windows Terminal · Virtual Desktops · Defender',
    milestoneFa: 'پرتوهای Hero · ترمینال Windows · دسکتاپ مجازی · Defender',
    accentHex: '#0EA5E9',
    secondaryHex: '#6366F1',
  },
  {
    id: 'act-2021',
    index: 8,
    startSec: 46.5,
    endSec: 53.0,
    yearStart: 2021,
    yearEnd: 2026,
    yearBadgeEn: '2021–2026',
    yearBadgeFa: '۲۰۲۱ تا ۲۰۲۶',
    chapterShortEn: '11',
    chapterShortFa: '۱۱',
    eraLabelEn: 'Windows 11',
    eraLabelFa: 'ویندوز ۱۱',
    titleEn: 'Bloom, Silk & The Living Frontier',
    titleFa: 'شکفتن ابریشم و مرز آینده',
    captionEn: 'Sculpted 3D Bloom silk unfurls behind Tabbed Explorer, Snap Layouts, Ctrl+K Spotlight, and Copilot.',
    captionFa: 'ابریشم سه‌بعدی Bloom پشت اکسپلورر تب‌دار، Snap Layouts، جستجوی Ctrl+K و Copilot می‌شکفد.',
    milestoneEn: '3D Silk Bloom · Tabbed Explorer · Snap Layouts · Ctrl+K · Copilot',
    milestoneFa: 'ابریشم Bloom · اکسپلورر تب‌دار · Snap Layouts · Ctrl+K · Copilot',
    accentHex: '#60CDFF',
    secondaryHex: '#818CF8',
  },
  {
    id: 'act-finale',
    index: 9,
    startSec: 53.0,
    endSec: 60.0,
    yearStart: 1985,
    yearEnd: 2026,
    yearBadgeEn: '1985–2026',
    yearBadgeFa: '۱۹۸۵ تا ۲۰۲۶',
    chapterShortEn: '2026',
    chapterShortFa: '۲۰۲۶',
    eraLabelEn: "Collector's Edition",
    eraLabelFa: 'نسخه کلکسیونی',
    titleEn: 'Windows Museum',
    titleFa: 'موزه ویندوز',
    captionEn: 'Every era preserved, playable, and synthesized live in pure client-side code.',
    captionFa: 'تمام نسل‌ها زنده، تعاملی و ساخته‌شده با کد خالص در مرورگر شما.',
    milestoneEn: '9 Eras · 11 Editions · 320+ Modules · 100% Pure Code',
    milestoneFa: '۹ نسل · ۱۱ ویرایش · 320+ ماژول · 100% کد خالص',
    accentHex: '#60CDFF',
    secondaryHex: '#FBBF24',
  },
] as const;

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeInOutQuart(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

export function easeInOutQuint(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

export function easeOutExpo(t: number): number {
  const x = clamp(t, 0, 1);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function getActAtTime(sec: number): IntroActDef {
  const t = clamp(sec, 0, TOTAL_INTRO_DURATION);
  for (let i = INTRO_ACTS.length - 1; i >= 0; i--) {
    if (t >= INTRO_ACTS[i].startSec) return INTRO_ACTS[i];
  }
  return INTRO_ACTS[0];
}

export function getActBlendWeight(sec: number, act: IntroActDef): number {
  const half = ACT_CROSSFADE_SEC * 0.5;
  const fadeIn = act.index === 0 ? 1 : smoothstep(act.startSec - half, act.startSec + half, sec);
  const fadeOut =
    act.index === INTRO_ACTS.length - 1
      ? 1
      : 1 - smoothstep(act.endSec - half, act.endSec + half, sec);
  return clamp(Math.min(fadeIn, fadeOut), 0, 1);
}

export function getInterpolatedYear(sec: number): number {
  const t = clamp(sec, 0, TOTAL_INTRO_DURATION);
  // Strict historical year locking inside every dedicated act
  if (t < 5.5) return 1985;
  if (t < 11.0) return 1992;
  if (t < 13.5) return 1995;
  if (t < 15.8) return Math.round(lerp(1995, 1998, easeInOutCubic((t - 13.5) / 2.3)));
  if (t < 17.0) return 1998;
  if (t < 23.5) return 2001;
  if (t < 29.5) return 2007;
  if (t < 35.5) return 2009;
  if (t < 38.0) return 2012;
  if (t < 39.5) return Math.round(lerp(2012, 2013, easeInOutCubic((t - 38.0) / 1.5)));
  if (t < 41.0) return 2013;
  if (t < 46.5) return 2015;
  if (t < 49.0) return 2021;
  if (t < 51.8) return Math.round(lerp(2021, 2026, easeInOutCubic((t - 49.0) / 2.8)));
  return 2026;
}

export function getDisplayYearLabel(sec: number): string {
  if (sec >= 53.0) return '1985–2026';
  return String(getInterpolatedYear(sec));
}

export function formatIntroTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
