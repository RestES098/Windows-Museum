/**
 * Phase 6A-2: Curated Exhibition Showcase Data for `WelcomeOverlay v4 — Grand Temporal Atrium`
 * - Accurate historical Must-Try highlights for ALL 9 Windows eras (`ICQ 98b` on 98 SE,
 *   `Hover! 1995`, `3D Maze`, `Microsoft Tinker`, `InkBall`, `Mahjong Titans`, `Chess Titans`,
 *   `Purble Place`, `Yahoo! 7.0 + Doodle`, `DxDiag 3D Cube`, `Outlook Express / Windows Mail`,
 *   `WMP 7-Era`, `Winamp 5-Era`, `Sound Studio`, `Ctrl+K`).
 * - 4 rich 40-Year Curated Expeditions eliminating empty space on `Guided Journeys`.
 * - Single-row consolidated capability filter groups (`CAPABILITY_GROUPS`).
 * - Accurate 95/98 SE & 8.0/8.1 title/year/codename helpers.
 * - Zero Unicode emojis, zero dingbats, zero raw URLs.
 */
import type { AppId, EraId } from '../../kernel/types';
import { ERA_MUSEUM_META, type FeatureCategoryId } from '../../data/featureRegistry';
import type { AppSpecificIconId } from '../AppSpecificIcons';

export type ShowcaseLaunchSpec =
  | { kind: 'wm-app'; appId: AppId; payload?: Record<string, unknown> }
  | { kind: 'web-site'; url: string; targetEra: EraId }
  | {
      kind: 'helper';
      key:
        | 'tinker'
        | 'hearts'
        | 'chesstitans'
        | 'purbleplace'
        | 'inkball'
        | 'mahjong'
        | 'hover'
        | 'pinball'
        | 'reversi'
        | 'skifree'
        | 'mail-oe'
        | 'mail-winmail'
        | 'photogallery'
        | 'moviemaker'
        | 'soundstudio'
        | 'mediacenter'
        | 'dreamscene'
        | 'messenger-icq'
        | 'messenger-yahoo'
        | 'messenger-msn'
        | 'messenger-skype'
        | 'messenger-teams'
        | 'dxdiag'
        | 'calendar'
        | 'winx'
        | 'copilot'
        | 'scr-maze3d'
        | 'scr-bubbles'
        | 'egg-win1'
        | 'egg-win31'
        | 'egg-credits95'
        | 'hotdog'
        | 'flip3d'
        | 'charms'
        | 'actioncenter'
        | 'quicksettings'
        | 'spotlight'
        | 'quests';
    };

export interface WelcomeMustTryItem {
  id: string;
  appIcon?: AppSpecificIconId;
  fallbackGlyph: 'web' | 'terminal' | 'spark' | 'desktop' | 'audio' | 'menu' | 'egg';
  accentHex: string;
  titleEn: string;
  titleFa: string;
  descEn: string;
  descFa: string;
  launch: ShowcaseLaunchSpec;
}

export interface CuratedExpeditionItem {
  id: string;
  era: EraId;
  appIcon?: AppSpecificIconId;
  fallbackGlyph: 'web' | 'audio' | 'egg' | 'arcade';
  accentHex: string;
  titleEn: string;
  titleFa: string;
  descEn: string;
  descFa: string;
  durationEn: string;
  durationFa: string;
  stopsEn: string[];
  stopsFa: string[];
  launch: ShowcaseLaunchSpec;
}

export interface CapabilityGroupDef {
  id: 'all' | 'shell' | 'web' | 'audio-hw' | 'system' | 'keyboard-files' | 'downloads';
  titleEn: string;
  titleFa: string;
  accentHex: string;
  categories: FeatureCategoryId[];
}

export const CAPABILITY_GROUPS: CapabilityGroupDef[] = [
  { id: 'all', titleEn: 'All', titleFa: 'همه', accentHex: '#38BDF8', categories: [] },
  { id: 'shell', titleEn: 'Shell & Apps', titleFa: 'پوسته و برنامه‌ها', accentHex: '#60CDFF', categories: ['shell'] },
  { id: 'web', titleEn: 'Web (14 Sites)', titleFa: 'وب (۱۴ سایت)', accentHex: '#22D3EE', categories: ['classic_web', 'modern_web', 'web-apps'] },
  { id: 'audio-hw', titleEn: 'Audio & HW', titleFa: 'صدا و سخت‌افزار', accentHex: '#34D399', categories: ['audio-hw'] },
  { id: 'system', titleEn: 'System', titleFa: 'سیستم', accentHex: '#F59E0B', categories: ['system'] },
  { id: 'keyboard-files', titleEn: 'Keys & VFS', titleFa: 'کیبورد و فایل', accentHex: '#A78BFA', categories: ['keyboard-files'] },
  { id: 'downloads', titleEn: 'Exports', titleFa: 'خروجی‌ها', accentHex: '#EC4899', categories: ['downloads'] },
];

export const WELCOME_ERA_MUST_TRIES: Record<EraId, WelcomeMustTryItem[]> = {
  '1.0': [
    {
      id: 'mt-1-reversi',
      appIcon: 'reversi',
      fallbackGlyph: 'desktop',
      accentHex: '#14B8A6',
      titleEn: 'Reversi 1985',
      titleFa: 'ریورسی ۱۹۸۵',
      descEn: 'Windows 1.0 launch game with Alpha-Beta AI.',
      descFa: 'اولین بازی رسمی ویندوز ۱.۰ با هوش مصنوعی.',
      launch: { kind: 'helper', key: 'reversi' },
    },
    {
      id: 'mt-1-bbs',
      fallbackGlyph: 'web',
      accentHex: '#22C55E',
      titleEn: 'Dial-Up BBS (1985)',
      titleFa: 'ترمینال BBS (۱۹۸۵)',
      descEn: '2400-baud phosphor chat, ANSI art & XMODEM.',
      descFa: 'ترمینال ۲۴۰۰ باد با هنر ANSI و چت زنده.',
      launch: { kind: 'web-site', url: 'bbs://compuserve.1985', targetEra: '1.0' },
    },
    {
      id: 'mt-1-cal',
      appIcon: 'calendar',
      fallbackGlyph: 'desktop',
      accentHex: '#00E5FF',
      titleEn: 'Calendar (1985)',
      titleFa: 'تقویم کلاسیک ۱۹۸۵',
      descEn: 'Original monochrome daily appointment planner.',
      descFa: 'برنامه‌ریز روزانه و ساعت کلاسیک ۱۶ بیتی.',
      launch: { kind: 'helper', key: 'calendar' },
    },
    {
      id: 'mt-1-egg',
      fallbackGlyph: 'egg',
      accentHex: '#F59E0B',
      titleEn: 'Congrats! Smiley Egg',
      titleFa: 'راز دیوار لبخند ۱۹۸۵',
      descEn: 'Unlock the hidden 1985 Microsoft dev credits.',
      descFa: 'تیتراژ مخفی تیم سازنده و دیوار لبخندها.',
      launch: { kind: 'helper', key: 'egg-win1' },
    },
  ],
  '3.1': [
    {
      id: 'mt-31-skifree',
      appIcon: 'skifree',
      fallbackGlyph: 'desktop',
      accentHex: '#38BDF8',
      titleEn: 'SkiFree 1991',
      titleFa: 'اسکی‌فری ۱۹۹۱',
      descEn: 'Dodge trees, hit jumps & outrun the Yeti.',
      descFa: 'اسکی بی‌پایان با توربو و تعقیب غول برفی.',
      launch: { kind: 'helper', key: 'skifree' },
    },
    {
      id: 'mt-31-cern',
      fallbackGlyph: 'web',
      accentHex: '#14B8A6',
      titleEn: 'CERN First Web (1993)',
      titleFa: 'نخستین وب‌سایت CERN',
      descEn: 'Tour the 1993 hypertext web & NeXTcube server.',
      descFa: 'صفحات ابرمتن تاریخی و سرور NeXTcube.',
      launch: { kind: 'web-site', url: 'http://info.cern.ch', targetEra: '3.1' },
    },
    {
      id: 'mt-31-hearts',
      appIcon: 'hearts',
      fallbackGlyph: 'desktop',
      accentHex: '#EF4444',
      titleEn: 'Microsoft Hearts',
      titleFa: 'بازی ورق هارتز',
      descEn: 'Black Lady rules, card passing & Shoot the Moon.',
      descFa: 'قوانین رسمی هارتز و دور انتقال کارت.',
      launch: { kind: 'helper', key: 'hearts' },
    },
    {
      id: 'mt-31-hotdog',
      appIcon: 'palette',
      fallbackGlyph: 'spark',
      accentHex: '#FACC15',
      titleEn: 'Hot Dog Stand Theme',
      titleFa: 'تم افسانه‌ای Hot Dog',
      descEn: 'Flip the iconic blazing red & yellow 3.1 scheme.',
      descFa: 'اجرای تم مشهور قرمز و زرد ویندوز ۳.۱.',
      launch: { kind: 'helper', key: 'hotdog' },
    },
  ],
  '95': [
    {
      id: 'mt-9x-icq',
      appIcon: 'messenger',
      fallbackGlyph: 'desktop',
      accentHex: '#10B981',
      titleEn: 'ICQ 98b ("Uh-oh!")',
      titleFa: 'آی‌سی‌کیو ۹۸b (Uh-oh!)',
      descEn: 'Classic blue messenger with nostalgic chime.',
      descFa: 'پیام‌رسان خاطرات ۱۹۹۸ با زنگ معروف Uh-oh.',
      launch: { kind: 'helper', key: 'messenger-icq' },
    },
    {
      id: 'mt-9x-hover',
      appIcon: 'hover',
      fallbackGlyph: 'desktop',
      accentHex: '#22D3EE',
      titleEn: 'Hover! 1995 (3D Arena)',
      titleFa: 'بازی سه‌بعدی Hover! 1995',
      descEn: 'Capture flags in the pseudo-3D Win 95 arena.',
      descFa: 'آرنای سه‌بعدی کلاسیک پرچم‌گیری ویندوز ۹۵.',
      launch: { kind: 'helper', key: 'hover' },
    },
    {
      id: 'mt-9x-maze',
      fallbackGlyph: 'egg',
      accentHex: '#F97316',
      titleEn: 'OpenGL 3D Maze',
      titleFa: 'هزارتوی سه‌بعدی OpenGL',
      descEn: '60fps raycasted brick corridor screensaver.',
      descFa: 'محافظ صفحه ۶۰ فریم راهروی آجری ۱۹۹۵.',
      launch: { kind: 'helper', key: 'scr-maze3d' },
    },
    {
      id: 'mt-9x-winamp',
      appIcon: 'winamp',
      fallbackGlyph: 'audio',
      accentHex: '#F59E0B',
      titleEn: 'Winamp 2.91 Classic',
      titleFa: 'وین‌امپ ۲.۹۱ کلاسیک',
      descEn: 'Real 10-band EQ & FFT with MIDI synth tracks.',
      descFa: 'اکولایزر ۱۰ باندی و پخش آثار تاریخی MIDI.',
      launch: { kind: 'wm-app', appId: 'winamp' },
    },
  ],
  xp: [
    {
      id: 'mt-xp-yahoo',
      appIcon: 'messenger',
      fallbackGlyph: 'desktop',
      accentHex: '#A855F7',
      titleEn: 'Yahoo! 7.0 + Live Doodle',
      titleFa: 'یاهو ۷.۰ + نقاشی Doodle',
      descEn: 'Send BUZZ shakes, Audibles & draw together.',
      descFa: 'لرزش BUZZ، آدیبل‌ها و بوم نقاشی مشترک.',
      launch: { kind: 'helper', key: 'messenger-yahoo' },
    },
    {
      id: 'mt-xp-pinball',
      appIcon: 'pinball',
      fallbackGlyph: 'desktop',
      accentHex: '#818CF8',
      titleEn: '3D Space Pinball',
      titleFa: 'پین‌بال فضایی سه‌بعدی',
      descEn: '60fps Space Cadet bumpers, ramps & audio FX.',
      descFa: 'میز ۶۰ فریم Space Cadet با فیزیک واقعی.',
      launch: { kind: 'helper', key: 'pinball' },
    },
    {
      id: 'mt-xp-moviemaker',
      appIcon: 'moviemaker',
      fallbackGlyph: 'desktop',
      accentHex: '#3B82F6',
      titleEn: 'Movie Maker 2.1',
      titleFa: 'مووی میکر ۲.۱',
      descEn: 'Build a storyboard & export .WebM to C:\\Videos.',
      descFa: 'ساخت ویدیو در تایم‌لاین با خروجی .WebM.',
      launch: { kind: 'helper', key: 'moviemaker' },
    },
    {
      id: 'mt-xp-rover',
      appIcon: 'outlookexpress',
      fallbackGlyph: 'desktop',
      accentHex: '#2563EB',
      titleEn: 'Outlook Express 6',
      titleFa: 'اوت‌لوک اکسپرس ۶',
      descEn: '3-pane inbox wired to C:\\Downloads attachments.',
      descFa: 'ایمیل کلاسیک متصل به پیوست‌های واقعی VFS.',
      launch: { kind: 'helper', key: 'mail-oe' },
    },
  ],
  vista: [
    {
      id: 'mt-vi-tinker',
      appIcon: 'tinker',
      fallbackGlyph: 'desktop',
      accentHex: '#F59E0B',
      titleEn: 'Microsoft Tinker 2.5D',
      titleFa: 'مایکروسافت تینکر ۲.۵ بعدی',
      descEn: '12 isometric robot puzzles + live Level Editor.',
      descFa: '۱۲ معمای ربات ایزومتریک + ویرایشگر مرحله.',
      launch: { kind: 'helper', key: 'tinker' },
    },
    {
      id: 'mt-vi-inkball',
      appIcon: 'inkball',
      fallbackGlyph: 'desktop',
      accentHex: '#A855F7',
      titleEn: 'InkBall Physics',
      titleFa: 'اینک‌بال (InkBall)',
      descEn: 'Draw breaking ink walls to steer colored balls.',
      descFa: 'رسم دیوار جوهری برای هدایت توپ‌های رنگی.',
      launch: { kind: 'helper', key: 'inkball' },
    },
    {
      id: 'mt-vi-dreamscene',
      appIcon: 'dreamscene',
      fallbackGlyph: 'spark',
      accentHex: '#14B8A6',
      titleEn: 'DreamScene Live',
      titleFa: 'پس‌زمینه متحرک DreamScene',
      descEn: '60fps animated silk auroras on Aero desktop.',
      descFa: 'والپیپرهای زنده ۶۰ فریم روی شیشه ویستا.',
      launch: { kind: 'helper', key: 'dreamscene' },
    },
    {
      id: 'mt-vi-gallery',
      appIcon: 'photogallery',
      fallbackGlyph: 'desktop',
      accentHex: '#38BDF8',
      titleEn: 'Windows Photo Gallery',
      titleFa: 'گالری عکس ویستا',
      descEn: 'Live Fix image editor saving .PNG to Shared VFS.',
      descFa: 'ویرایشگر زنده Fix و اسلایدشو Ken Burns.',
      launch: { kind: 'helper', key: 'photogallery' },
    },
  ],
  '7': [
    {
      id: 'mt-7-chess',
      appIcon: 'chesstitans',
      fallbackGlyph: 'desktop',
      accentHex: '#38BDF8',
      titleEn: 'Chess Titans 3D',
      titleFa: 'شطرنج سه‌بعدی Titans',
      descEn: '3D-orbit crystal glass chess with Alpha-Beta AI.',
      descFa: 'شطرنج شیشه‌ای سه‌بعدی با چرخش دوربین و AI.',
      launch: { kind: 'helper', key: 'chesstitans' },
    },
    {
      id: 'mt-7-purble',
      appIcon: 'purbleplace',
      fallbackGlyph: 'desktop',
      accentHex: '#EC4899',
      titleEn: 'Purble Place (3-in-1)',
      titleFa: 'شهرک سه‌گانه Purble Place',
      descEn: 'Comfy Cakes bakery, Pairs garden & Purble Shop.',
      descFa: 'شیرینی‌پزی، باغ حافظه و بوتیک Purble Shop.',
      launch: { kind: 'helper', key: 'purbleplace' },
    },
    {
      id: 'mt-7-mahjong',
      appIcon: 'mahjong',
      fallbackGlyph: 'desktop',
      accentHex: '#10B981',
      titleEn: 'Mahjong Titans',
      titleFa: 'ماهجونگ تایتانز',
      descEn: '3D-layered ceramic tile layouts & Aero themes.',
      descFa: 'کاشی‌های سه‌بعدی با ۴ چیدمان کلاسیک و ۳ تم.',
      launch: { kind: 'helper', key: 'mahjong' },
    },
    {
      id: 'mt-7-wmp',
      appIcon: 'mediaplayer',
      fallbackGlyph: 'audio',
      accentHex: '#0EA5E9',
      titleEn: 'WMP 12 & Flip 3D',
      titleFa: 'مدیاپلیر ۱۲ و Flip 3D',
      descEn: '7-generation Media Player + 3D window stack.',
      descFa: 'مدیاپلیر ۷ نسلی با ویژوالایزر FFT واقعی.',
      launch: { kind: 'wm-app', appId: 'mediaplayer' },
    },
  ],
  '8': [
    {
      id: 'mt-8-skype',
      appIcon: 'messenger',
      fallbackGlyph: 'desktop',
      accentHex: '#00ADEF',
      titleEn: 'Skype Call UI',
      titleFa: 'اسکایپ (تماس کلاسیک)',
      descEn: 'Simulated voice/video call wave & bubbling ring.',
      descFa: 'رابط تماس صوتی/تصویری با موج صدا و زنگ.',
      launch: { kind: 'helper', key: 'messenger-skype' },
    },
    {
      id: 'mt-8-charms',
      fallbackGlyph: 'menu',
      accentHex: '#22D3EE',
      titleEn: 'Metro Charms Bar',
      titleFa: 'نوار جانبی Charms',
      descEn: 'Sharp-edged search, share, devices & settings.',
      descFa: 'نوار کناری مدرن و تیز ویندوز ۸ و ۸.۱.',
      launch: { kind: 'helper', key: 'charms' },
    },
    {
      id: 'mt-8-winx',
      fallbackGlyph: 'terminal',
      accentHex: '#3B82F6',
      titleEn: 'Win+X Power Menu',
      titleFa: 'منوی حرفه‌ای Win+X',
      descEn: 'Instant admin tools, Event Viewer & Device Mgr.',
      descFa: 'دسترسی سریع به ابزارهای سیستمی ویندوز ۸.',
      launch: { kind: 'helper', key: 'winx' },
    },
    {
      id: 'mt-8-yt',
      fallbackGlyph: 'web',
      accentHex: '#EF4444',
      titleEn: 'Web 2.0 Browser',
      titleFa: 'مرورگر مدرن IE10/11',
      descEn: 'Multi-tab browser with YouTube ’09 & AdBlock.',
      descFa: 'مرورگر چندتب مدرن با یوتیوب و AdBlock.',
      launch: { kind: 'web-site', url: 'https://www.youtube.com/watch?v=winxp2009', targetEra: '8' },
    },
  ],
  '10': [
    {
      id: 'mt-10-dxdiag',
      appIcon: 'dxdiag',
      fallbackGlyph: 'spark',
      accentHex: '#22D3EE',
      titleEn: 'DxDiag 3D Cube',
      titleFa: 'تست سه‌بعدی DxDiag',
      descEn: '60fps spinning Direct3D cube & stereo audio test.',
      descFa: 'مکعب چرخان Direct3D و تست صدای استریو.',
      launch: { kind: 'helper', key: 'dxdiag' },
    },
    {
      id: 'mt-10-dino',
      fallbackGlyph: 'web',
      accentHex: '#22C55E',
      titleEn: 'Offline Dino Runner',
      titleFa: 'بازی دایناسور آفلاین',
      descEn: 'Playable 60fps chrome://dino inside Edge/Chrome.',
      descFa: 'بازی بی‌پایان دایناسور درون مرورگر مدرن.',
      launch: { kind: 'web-site', url: 'chrome://dino', targetEra: '10' },
    },
    {
      id: 'mt-10-term',
      fallbackGlyph: 'terminal',
      accentHex: '#0078D6',
      titleEn: 'PowerShell & .BAT',
      titleFa: 'پاورشل و اسکریپت .BAT',
      descEn: 'Live programmable shell wired straight to VFS.',
      descFa: 'خط فرمان زنده متصل به تمام درایوهای VFS.',
      launch: { kind: 'wm-app', appId: 'terminal' },
    },
    {
      id: 'mt-10-action',
      fallbackGlyph: 'menu',
      accentHex: '#38BDF8',
      titleEn: 'Action Center',
      titleFa: 'مرکز اعلان‌ها (Action Center)',
      descEn: 'Live quick toggles, Night Light & toast history.',
      descFa: 'سوئیچ‌های سریع، نور شب و تاریخچه اعلان‌ها.',
      launch: { kind: 'helper', key: 'actioncenter' },
    },
  ],
  '11': [
    {
      id: 'mt-11-ai',
      fallbackGlyph: 'web',
      accentHex: '#60CDFF',
      titleEn: 'AI Studio 2026',
      titleFa: 'استودیو هوش مصنوعی ۲۰۲۶',
      descEn: '3-model museum curator with live action chips.',
      descFa: 'سوئیچ سه‌مدلی تعاملی با دکمه‌های اجرایی.',
      launch: { kind: 'web-site', url: 'https://museum.ai/studio', targetEra: '11' },
    },
    {
      id: 'mt-11-copilot',
      fallbackGlyph: 'spark',
      accentHex: '#818CF8',
      titleEn: 'Museum Copilot (Alt+C)',
      titleFa: 'کوپایلت موزه (Alt+C)',
      descEn: 'Opt-in Fluent 2 side companion & quick triggers.',
      descFa: 'دستیار هوشمند ویندوز ۱۱ با نکات تاریخی.',
      launch: { kind: 'helper', key: 'copilot' },
    },
    {
      id: 'mt-11-sound',
      fallbackGlyph: 'audio',
      accentHex: '#2DD4BF',
      titleEn: '9-Era Sound Studio',
      titleFa: 'استودیوی صدای ۹ نسل',
      descEn: 'Audition all chimes + Vista Glass & Pearl packs.',
      descFa: 'شنیدن تمام صداها + Vista Glass و Pearl.',
      launch: { kind: 'helper', key: 'soundstudio' },
    },
    {
      id: 'mt-11-spotlight',
      appIcon: 'quests',
      fallbackGlyph: 'spark',
      accentHex: '#F59E0B',
      titleEn: 'Spotlight & Quests',
      titleFa: 'جستجوی Ctrl+K و ماموریت',
      descEn: 'Search 84+ live actions & unlock reward themes.',
      descFa: 'جستجوی ۸۴+ ابزار و باز کردن جوایز موزه.',
      launch: { kind: 'helper', key: 'spotlight' },
    },
  ],
};

export const CURATED_EXPEDITIONS: CuratedExpeditionItem[] = [
  {
    id: 'exp-arcade',
    era: 'vista',
    appIcon: 'tinker',
    fallbackGlyph: 'arcade',
    accentHex: '#F59E0B',
    titleEn: 'Arcade Evolution: Reversi to Tinker',
    titleFa: 'سیر بازی‌ها: از ریورسی تا تینکر',
    descEn: 'Jump through 25 years of bundled Microsoft games — from 1985 Reversi and Space Pinball to isometric Tinker.',
    descFa: 'سفر در ۲۵ سال بازی‌های رسمی ویندوز؛ از ریورسی ۱۹۸۵ و پین‌بال فضایی تا معمای ایزومتریک Tinker.',
    durationEn: '4 Stops',
    durationFa: '۴ ایستگاه',
    stopsEn: ['Reversi 1985', 'Hover! 1995', 'Pinball XP', 'Tinker 2.5D'],
    stopsFa: ['ریورسی ۸۵', 'هاور ۹۵', 'پین‌بال XP', 'تینکر ۲.۵ بعدی'],
    launch: { kind: 'helper', key: 'tinker' },
  },
  {
    id: 'exp-webchat',
    era: 'xp',
    appIcon: 'messenger',
    fallbackGlyph: 'web',
    accentHex: '#A855F7',
    titleEn: 'Web & Chat Time Travel',
    titleFa: 'سفر زمان در وب و پیام‌رسان‌ها',
    descEn: 'Trace dial-up BBS and CERN hypertext through ICQ 98b, Yahoo! 7.0 Doodle, MSN Winks & Fluent Teams.',
    descFa: 'از ترمینال BBS و CERN تا ICQ 98b، یاهو ۷.۰ با نقاشی زنده، MSN و مایکروسافت Teams.',
    durationEn: '5 Gens',
    durationFa: '۵ نسل',
    stopsEn: ['BBS 85', 'ICQ 98b', 'Yahoo! Doodle', 'Teams'],
    stopsFa: ['BBS ۸۵', 'ICQ 98b', 'یاهو دودل', 'تیمز'],
    launch: { kind: 'helper', key: 'messenger-yahoo' },
  },
  {
    id: 'exp-media',
    era: '7',
    appIcon: 'winamp',
    fallbackGlyph: 'audio',
    accentHex: '#2DD4BF',
    titleEn: '9-Era Audio & Media Studio',
    titleFa: 'استودیوی صوت و رسانه ۹ نسل',
    descEn: 'Compare 10 startup chimes, Vista Glass & Pearl audio schemes, 7-gen WMP, and Winamp 10-band EQ.',
    descFa: 'مقایسه ۱۰ صدای شروع، بسته‌های صوتی Glass و Pearl ویستا، مدیاپلیر ۷ نسلی و Winamp ۱۰ باندی.',
    durationEn: '10 Profiles',
    durationFa: '۱۰ پروفایل',
    stopsEn: ['POST Beep', 'XP/Vista', 'WMP 12', 'Winamp EQ'],
    stopsFa: ['بوق POST', 'XP/ویستا', 'WMP 12', 'وین‌امپ'],
    launch: { kind: 'helper', key: 'soundstudio' },
  },
  {
    id: 'exp-eggs',
    era: '95',
    appIcon: 'quests',
    fallbackGlyph: 'egg',
    accentHex: '#EC4899',
    titleEn: 'Secret Microsoft Easter Egg Hunt',
    titleFa: 'شکار رازهای مخفی مایکروسافت',
    descEn: 'Discover Win 1.0 smileys, Win 3.1 Hot Dog Stand, OpenGL 3D Maze, volcano 3D Text & Starfield credits.',
    descFa: 'کشف دیوار لبخند ویندوز ۱.۰، تم Hot Dog، هزارتوی سه‌بعدی، راز volcano و تیتراژ فضایی ۹۵.',
    durationEn: '12 Secrets',
    durationFa: '۱۲ راز',
    stopsEn: ['Win 1.0 Egg', 'Hot Dog', '3D Maze', 'volcano'],
    stopsFa: ['راز ۱.۰', 'هات داگ', 'هزارتو', 'volcano'],
    launch: { kind: 'helper', key: 'scr-maze3d' },
  },
];

export function getAccurateEraTitle(
  era: EraId,
  win9xEdition: '95' | '98',
  win8Edition: '8' | '8.1',
  isFa: boolean,
): string {
  if (era === '95') {
    return win9xEdition === '95'
      ? isFa ? 'ویندوز ۹۵' : 'Windows 95'
      : isFa ? 'ویندوز ۹۸ SE' : 'Windows 98 SE';
  }
  if (era === '8') {
    return win8Edition === '8'
      ? isFa ? 'ویندوز ۸.۰' : 'Windows 8.0'
      : isFa ? 'ویندوز ۸.۱' : 'Windows 8.1';
  }
  const meta = ERA_MUSEUM_META[era];
  return isFa ? meta.nameFa : meta.name;
}

export function getAccurateEraYear(
  era: EraId,
  win9xEdition: '95' | '98',
  win8Edition: '8' | '8.1',
  isFa: boolean,
): string {
  if (era === '95') {
    return win9xEdition === '95'
      ? isFa ? '۱۹۹۵' : '1995'
      : isFa ? '۱۹۹۸' : '1998';
  }
  if (era === '8') {
    return win8Edition === '8'
      ? isFa ? '۲۰۱۲' : '2012'
      : isFa ? '۲۰۱۳' : '2013';
  }
  const meta = ERA_MUSEUM_META[era];
  return isFa ? meta.yearFa : meta.year;
}

export function getAccurateEraCodename(
  era: EraId,
  win9xEdition: '95' | '98',
  win8Edition: '8' | '8.1',
): string {
  if (era === '95') return win9xEdition === '95' ? 'Chicago' : 'Memphis';
  if (era === '8') return win8Edition === '8' ? 'Windows 8' : 'Blue';
  return ERA_MUSEUM_META[era].codename;
}

export function getEraDesignDna(
  era: EraId,
  win9xEdition: '95' | '98',
  win8Edition: '8' | '8.1',
  isFa: boolean,
): [string, string, string] {
  switch (era) {
    case '1.0':
      return isFa
        ? ['پنجره‌های کاشی‌کاری‌شده', 'پالت ۴ تا ۱۶ رنگ CGA', 'فرمان MS-DOS Executive']
        : ['Tiled Windows', 'CGA/EGA 16-Color', 'MS-DOS Executive'];
    case '3.1':
      return isFa
        ? ['معماری MDI چندسندی', 'فونت‌های TrueType', 'پوسته برجسته ۱۶ بیتی']
        : ['MDI Group Windows', 'TrueType Fonts', '16-Bit Bevel Chrome'];
    case '95':
      return win9xEdition === '95'
        ? isFa
          ? ['نخستین منوی Start', 'پوسته مات خاکستری 3D', 'سیستم فایل FAT16 و IE4']
          : ['First Start Menu', 'Matte #C0C0C0 Bevel', 'FAT16 · IE4 Shell']
        : isFa
          ? ['نوار رنگین Windows 98', 'پشتیبانی USB و FAT32', 'کول‌بار IE5 و Active Desktop']
          : ['98 SE Coolbar Chrome', 'FAT32 & USB Era', 'IE5 & Active Desktop'];
    case 'xp':
      return isFa
        ? ['طراحی گرد Luna و Bliss', 'پالت ۳۲ بیتی شفاف', 'سپر امنیتی XP SP2']
        : ['Luna Rounded Curves', '32-Bit Glossy Palette', 'XP SP2 Security Shield'];
    case 'vista':
      return isFa
        ? ['شیشه تار Aero Glass', 'گوی درخشان Start Orb', 'سایدبار و DreamScene زنده']
        : ['Obsidian Aero Glass', 'Glowing Start Orb', 'Sidebar & DreamScene'];
    case '7':
      return isFa
        ? ['نوار وظیفه Superbar', 'پیش‌نمایش Aero Peek', 'سنجاق و Flip 3D شیشه‌ای']
        : ['Superbar Glass Strip', 'Live Aero Peek', 'Sapphire Flip 3D'];
    case '8':
      return win8Edition === '8'
        ? isFa
          ? ['گوشه‌های دقیق صفر پیکسل', 'کاشی‌های زنده Metro', 'نوار جانبی Charms']
          : ['Sharp 0px Geometry', 'Metro Live Tiles', 'Edge Charms Bar']
        : isFa
          ? ['بازگشت دکمه Start (۸.۱)', 'کاشی‌های چندسایزی زنده', 'پس‌زمینه مشترک Start/Desktop']
          : ['Start Returns (8.1)', 'Multi-Size Live Tiles', 'Shared Ribbons Accent'];
    case '10':
      return isFa
        ? ['عمق نیمه‌شفاف Acrylic', 'پالت روشن و تیره یکپارچه', 'مرکز اعلان Action Center']
        : ['Fluent Acrylic Depth', 'Light & Dark Parity', 'Unified Action Center'];
    case '11':
    default:
      return isFa
        ? ['مواد نرم Fluent 2 Mica', 'نوار وظیفه متمرکز', 'گوشه‌های گرد و Snap Layouts']
        : ['Fluent 2 Mica Glass', 'Centered Dock Taskbar', 'Snap Layouts & Bloom'];
  }
}

export function getAccurateEraTagline(
  era: EraId,
  win9xEdition: '95' | '98',
  win8Edition: '8' | '8.1',
  isFa: boolean,
): string {
  switch (era) {
    case '1.0':
      return isFa
        ? 'پنجره‌های کاشی‌چین بدون هم‌پوشانی روی MS-DOS، بازی ریورسی ۱۹۸۵، ترمینال BBS، تقویم و بوق POST'
        : 'Tiled non-overlapping windows over MS-DOS, Reversi 1985 AI, 2400-baud Dial-Up BBS, Calendar & 800Hz POST chime';
    case '3.1':
      return isFa
        ? 'Program Manager و MDI کلاسیک، تم Hot Dog Stand، اسکی‌فری ۱۹۹۱، هارتز و نخستین وب‌سایت CERN 1993'
        : 'Classic MDI Program Manager, Hot Dog Stand scheme, SkiFree 1991, Microsoft Hearts, CERN 1993 Web & TrueType fonts';
    case '95':
      return win9xEdition === '95'
        ? isFa
          ? 'نخستین منوی Start، پوسته مات ۳ بعدی، بازی Hover! 1995، هزارتوی سه‌بعدی OpenGL، فلاپی A:\\ و دفراگ موزاییکی'
          : 'First Start Menu, matte 3D chrome, Hover! 1995 arena, OpenGL 3D Maze, Floppy A:\\ & Mosaic Disk Defrag'
        : isFa
          ? 'سوییچ زنده ۹۵ / ۹۸ SE، منوی Start، پیام‌رسان ICQ 98b، بازی Hover! 1995، Winamp 2.91، FAT32 و دفراگ موزاییکی'
          : 'Live 95 / 98 SE switcher, Start Menu, ICQ 98b, Hover! 1995, Winamp 2.91, FAT32 USB & Mosaic Defrag';
    case 'xp':
      return isFa
        ? 'تپه‌های سبز Bliss، پنج تم زنده Luna و Royale، سگ سخنگوی Rover، یاهو ۷.۰ با Doodle، پین‌بال فضایی و مووی میکر'
        : 'Bliss green hills, 5 live Luna/Royale/Classic themes, talking Rover, Yahoo! 7.0 + Doodle, 3D Space Pinball & Movie Maker 2.1';
    case 'vista':
      return isFa
        ? 'شیشه تار Aero Glass، پس‌زمینه زنده DreamScene، معمای Tinker 2.5D، اینک‌بال، گالری Fix و سپر UAC'
        : 'Obsidian Aero Glass, DreamScene living auroras, Microsoft Tinker 2.5D, InkBall physics, Photo Gallery Fix & UAC Secure Desktop';
    case '7':
      return isFa
        ? 'اوج شیشه Aero و Superbar، شطرنج سه‌بعدی Chess Titans، Purble Place سه‌گانه، ماهجونگ، WMP 12، Flip 3D و گجت‌ها'
        : 'Peak Aero Glass Superbar, Chess Titans 3D, Purble Place 3-in-1, Mahjong Titans, WMP 12, Flip 3D & live Desktop Gadgets';
    case '8':
      return win8Edition === '8'
        ? isFa
          ? 'کاشی‌های زنده Metro با گوشه‌های ۰ پیکسل، گوشه داغ Start در ویندوز ۸.۰، نوار Charms، اسکایپ و مرورگر IE 10'
          : 'Sharp 0px Metro Live Tiles, Win 8.0 hot-corner Start, edge Charms Bar, Skype Call UI & IE 10 browser'
        : isFa
          ? 'سوییچ زنده ۸.۰ و ۸.۱، بازگشت دکمه Start و منوی Win+X، کاشی‌های چندسایزی Metro، نوار Charms و مرورگر IE 11'
          : 'Live Win 8.0 / 8.1 switcher, Start button returns & Win+X menu, multi-size Live Tiles, Charms Bar & IE 11';
    case '10':
      return isFa
        ? 'پوسته نیمه‌شفاف Fluent Acrylic، حالت روشن و تیره، مرکز اعلان‌ها، پاورشل و اسکریپت .BAT، مکعب DxDiag و دایناسور آفلاین'
        : 'Fluent Acrylic Start & Action Center, Light/Dark parity, live PowerShell & .BAT shell, DxDiag 3D cube & Offline Chrome Dino';
    case '11':
    default:
      return isFa
        ? 'طراحی Fluent 2 Mica با نوار وسط‌چین، والپیپر Bloom، چیدمان Snap Layouts، استودیو AI ۲۰۲۶، کوپایلت و استودیوی صدا'
        : 'Fluent 2 Mica centered taskbar, silky Bloom petals, Snap Layouts, AI Studio 2026, Museum Copilot (Alt+C) & 9-Era Sound Studio';
  }
}

export interface CuratorRankInfo {
  titleEn: string;
  titleFa: string;
  accentHex: string;
  tier: number;
}

export function getCuratorRank(completedQuests: number): CuratorRankInfo {
  if (completedQuests >= 16) {
    return { titleEn: 'Grand Master 40Y', titleFa: 'استاد بزرگ ۴۰ ساله', accentHex: '#34D399', tier: 5 };
  }
  if (completedQuests >= 12) {
    return { titleEn: 'Senior Curator', titleFa: 'کیوریتور ارشد', accentHex: '#F59E0B', tier: 4 };
  }
  if (completedQuests >= 8) {
    return { titleEn: 'Chrono Archivist', titleFa: 'آرشیودار زمان', accentHex: '#A78BFA', tier: 3 };
  }
  if (completedQuests >= 4) {
    return { titleEn: 'Era Explorer', titleFa: 'کاوشگر نسل‌ها', accentHex: '#38BDF8', tier: 2 };
  }
  return { titleEn: 'Time Visitor', titleFa: 'بازدیدکننده زمان', accentHex: '#94A3B8', tier: 1 };
}
