/**
 * Official Creator Signature, Social Links, AI Orchestration & Museum Edition Metadata.
 * Single source of truth for AboutModal, WelcomeOverlay, ChronoDock, Collector Cards, and all exported PNGs.
 */
export const CREATOR_META = {
  museumNameEn: 'Windows Museum',
  museumNameFa: 'موزه ویندوز',
  fullTitleEn: 'Windows Museum — 40 Years of Windows',
  fullTitleFa: 'موزه ویندوز — ۴۰ سال تاریخ سیستم‌عامل',
  versionTagEn: "Collector's Edition",
  versionTagFa: 'نسخه کلکسیونی',
  editionBadgeEn: "Windows Museum · Collector's Edition",
  editionBadgeFa: 'موزه ویندوز · نسخه کلکسیونی',
  creatorNameEn: 'Hossein Eslami',
  creatorNameFa: 'حسین اسلامی',
  linkedinLabel: 'Hossein Eslami',
  linkedinPlatformEn: 'LinkedIn',
  linkedinPlatformFa: 'لینکدین',
  linkedinUrl: 'https://www.linkedin.com/in/hossein-eslami-0aa21b3a1',
  githubHandle: 'RestES098',
  githubPlatformEn: 'GitHub',
  githubPlatformFa: 'گیت‌هاب',
  githubUrl: 'https://github.com/RestES098',
  ideEnvironment: 'Antigravity',
  workflowModeEn: 'Orchestrator Mode · Surgical Multi-Phase Architecture',
  workflowModeFa: 'حالت Orchestrator · معماری چندفازی و کنترل‌شده',
  aiModels: [
    {
      id: 'opus',
      name: 'Claude Opus 5.5',
      accent: '#D97757',
      roleEn: 'System Architecture & Design Craft',
      roleFa: 'معماری کلان و ظرافت طراحی تعاملی',
      chipsEn: ['Adaptive 9-Era UI', 'About Exhibition', 'Design Language'],
      chipsFa: ['معماری تطبیقی ۹ نسلی', 'نمایشگاه درباره', 'زبان طراحی'],
    },
    {
      id: 'neon',
      name: 'Gemini 4 Neon',
      accent: '#38BDF8',
      roleEn: 'Creative Engines & Visual Dynamics',
      roleFa: 'موتورهای خلاقانه و پویایی گرافیکی',
      chipsEn: ['Interactive Motion', 'Procedural SVG', 'Visual Systems'],
      chipsFa: ['انیمیشن تعاملی', 'گرافیک وکتوری SVG', 'سیستم‌های بصری'],
    },
    {
      id: 'carbon',
      name: 'Gemini 4 Carbon',
      accent: '#A78BFA',
      roleEn: 'Core Logic & Zero-Regression Precision',
      roleFa: 'منطق هسته و مهندسی دقیق بدون خطا',
      chipsEn: ['State & VFS Safety', 'TypeScript Precision', 'Regression Control'],
      chipsFa: ['ایمنی منطق و VFS', 'دقت TypeScript', 'کنترل صفر-بازگشت'],
    },
  ],
  techStack: [
    'React 19',
    'TypeScript',
    'Tailwind CSS',
    'Vite',
    'HTML5 Canvas (60fps)',
    'Web Audio API DSP',
    'IndexedDB',
    'Shared VFS',
  ],
} as const;

export type AiModelId = (typeof CREATOR_META.aiModels)[number]['id'];

export interface BlueprintTechnique {
  id:
    | 'prompt-vibe'
    | 'zero-regression'
    | 'visual-qa'
    | 'adaptive-ui'
    | 'shared-vfs'
    | 'web-audio'
    | 'canvas-svg'
    | 'window-rtl';
  labelEn: string;
  labelFa: string;
  descEn: string;
  descFa: string;
  engines: readonly AiModelId[];
}

export const BLUEPRINT_TECHNIQUES: readonly BlueprintTechnique[] = [
  {
    id: 'prompt-vibe',
    labelEn: 'Prompt Architecture & Vibe Coding',
    labelFa: 'معماری پرامپت و Vibe Coding',
    descEn: 'Structured specification decomposition paired with iterative multi-model orchestration and strict acceptance gates.',
    descFa: 'تجزیه دقیق مشخصات فنی همراه با ارکستراسیون چندمدلی و گیت‌های پذیرش سخت‌گیرانه در هر مرحله.',
    engines: ['opus', 'neon', 'carbon'],
  },
  {
    id: 'zero-regression',
    labelEn: 'Allowlist-Locked Zero-Regression Gates',
    labelFa: 'قفل فایل‌های مجاز و کنترل صفر-بازگشت',
    descEn: 'Strict per-phase file allowlists, isolated surgical diffs, and automated TypeScript/Vite build gates after every wave.',
    descFa: 'فهرست فایل‌های مجاز در هر فاز، ویرایش‌های جراحی ایزوله و بررسی خودکار TypeScript و بیلد Vite.',
    engines: ['opus', 'carbon'],
  },
  {
    id: 'visual-qa',
    labelEn: 'Pixel-by-Pixel Visual QA & Forensic Audits',
    labelFa: 'ممیزی بصری پیکسل‌به‌پیکسل و رفع خطای ریشه‌ای',
    descEn: 'Screenshot-driven layout verification across all 9 eras, both RTL/LTR directions, and mobile viewports with root-cause fixes.',
    descFa: 'بررسی دقیق چیدمان تمام ۹ نسل در حالت‌های RTL/LTR و موبایل با عیب‌یابی ریشه‌ای هر ناسازگاری.',
    engines: ['opus', 'neon'],
  },
  {
    id: 'adaptive-ui',
    labelEn: 'Adaptive 9-Era Material & Shell Engine',
    labelFa: 'موتور تطبیقی پوسته و بافت ۹ نسل',
    descEn: 'Dynamic design tokens that morph borders, chrome, shadows, glass blur, and snap physics from Windows 1.0 to 11.',
    descFa: 'توکن‌های طراحی پویا که قاب، بافت، سایه‌ها، شیشه Aero و فیزیک پنجره را از ویندوز ۱.۰ تا ۱۱ تطبیق می‌دهند.',
    engines: ['opus', 'neon'],
  },
  {
    id: 'shared-vfs',
    labelEn: 'Shared VFS (C:–G:) & IndexedDB Media',
    labelFa: 'فایل‌سیستم اشتراکی (C:–G:) و کتابخانه IndexedDB',
    descEn: 'Persistent time-travel drives shared across all eras plus real local MP3/MP4 storage with pure-TS ID3 metadata parsing.',
    descFa: 'درایوهای ماندگار و مشترک بین تمام نسل‌ها به‌همراه ذخیره واقعی MP3/MP4 در IndexedDB و پارسر ID3.',
    engines: ['carbon'],
  },
  {
    id: 'web-audio',
    labelEn: 'Zero-Asset Web Audio DSP (10 Eras)',
    labelFa: 'موتور صوتی DSP ده نسلی بدون فایل صوتی',
    descEn: 'Real-time synthesized startup chimes, shutdown chords, convolution reverb, hardware foley, and 10-band EQ with zero MP3s.',
    descFa: 'سنتز زنده زنگ‌های شروع، خاموشی، ریورب، افکت سخت‌افزار و اکولایزر ۱۰ باندی بدون هیچ فایل MP3 خارجی.',
    engines: ['neon', 'carbon'],
  },
  {
    id: 'canvas-svg',
    labelEn: '60fps High-DPI Procedural Canvas & SVG',
    labelFa: 'گرافیک ۶۰ فریم High-DPI با Canvas و SVG',
    descEn: 'DPR-clamped live mini-OS cinemas, 3D boards, glossy era iconography, wallpapers, and 1800x1125 collector cards in pure code.',
    descFa: 'سینمای زنده ۶۰ فریم، تخته‌های سه‌بعدی، آیکون‌ها، والپیپرها و کارت‌های کلکسیونی ۱۸۰۰×۱۱۲۵ با کد خالص.',
    engines: ['neon', 'opus'],
  },
  {
    id: 'window-rtl',
    labelEn: 'Unified Window Stack & Bilingual RTL/LTR',
    labelFa: 'پشته پنجره یکپارچه و دوزبانه RTL/LTR',
    descEn: 'Global z-index focus manager, Aero Snap & Shake physics, keyboard shortcuts, and seamless Persian/English layout symmetry.',
    descFa: 'مدیریت یکپارچه z-index و فوکوس، فیزیک Snap و Shake، میانبرهای کیبورد و تقارن کامل فارسی/انگلیسی.',
    engines: ['opus', 'carbon'],
  },
] as const;
