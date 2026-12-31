import type { ClassicSiteId } from './browserTypes';
import { CLASSIC_SITES_CATALOG, resolveClassicUrl } from './classicWebRegistry';
import type {
  ModernEraId,
  ModernSiteId,
  ModernSiteMeta,
  SslCertInfo,
} from './modernBrowserTypes';

export const MODERN_SITES_CATALOG: ModernSiteMeta[] = [
  {
    id: 'youtube09',
    url: 'https://www.youtube.com/watch?v=winxp2009',
    title: 'YouTube — Broadcast Yourself (2009)',
    titleFa: 'یوتیوب کلاسیک ۲۰۰۹ (۵ ستاره)',
    year: '2009',
    eraHint: 'vista',
    accentHex: '#DC2626',
    keywords: ['youtube', 'video', '2009', 'flash', 'hypercam', 'stars', 'music'],
    descriptionEn: 'Classic 4:3 player with 5-star ratings, yellow subscribe button & 2009 comments.',
    descriptionFa: 'پخش‌کننده کلاسیک ۴:۳ با امتیاز ۵ ستاره، دکمه سابسکرایب زرد و کامنت‌های ۲۰۰۹.',
    curatorNoteEn: 'Before likes/dislikes arrived in 2010, YouTube used a 5-star rating system and relied on Adobe Flash Player.',
    curatorNoteFa: 'پیش از دکمه لایک در ۲۰۱۰، یوتیوب با امتیاز ۵ ستاره و پخش‌کننده فلش شناخته می‌شد.',
    techStack: 'XHTML 1.0 · Flash Player 10 · TLS 1.0',
    ssl: { issuedTo: 'www.youtube.com', issuedBy: 'VeriSign Class 3', protocol: 'TLS 1.0', cipher: 'AES-128-CBC', validPeriod: '2008 – 2011', secure: true },
  },
  {
    id: 'facebook09',
    url: 'https://www.facebook.com/home.php',
    title: 'Facebook Classic Wall (2009)',
    titleFa: 'فیس‌بوک کلاسیک ۲۰۰۹ (وال و پوک)',
    year: '2009',
    eraHint: '7',
    accentHex: '#3B5998',
    keywords: ['facebook', 'fb', 'wall', 'poke', '2009', 'news feed', 'social'],
    descriptionEn: 'Iconic steel-blue 2009 News Feed, Wall posts, Pokes & retro status updates.',
    descriptionFa: 'فید آبی کلاسیک ۲۰۰۹ همراه با دیوار پیام‌ها، دکمه Poke و وضعیت‌های نوستالژیک.',
    curatorNoteEn: 'In 2009 Facebook transitioned from regional college networks into the global News Feed era with Pokes and simple blue chrome.',
    curatorNoteFa: 'در ۲۰۰۹ فیس‌بوک با طراحی آبی ساده، دیوار پیام و قابلیت معروف Poke اوج گرفت.',
    techStack: 'PHP · BigPipe · TLS 1.0',
    ssl: { issuedTo: 'www.facebook.com', issuedBy: 'DigiCert High Assurance', protocol: 'TLS 1.1', cipher: 'AES-256-CBC', validPeriod: '2009 – 2012', secure: true },
  },
  {
    id: 'wikipedia10',
    url: 'https://en.wikipedia.org/wiki/Microsoft_Windows',
    title: 'Wikipedia — Vector (2010)',
    titleFa: 'ویکی‌پدیا ۲۰۱۰ (مقاله تاریخ ویندوز)',
    year: '2010',
    eraHint: '8',
    accentHex: '#3366CC',
    keywords: ['wikipedia', 'wiki', 'encyclopedia', 'windows', '2010', 'article'],
    descriptionEn: 'Clean Vector-skin encyclopedia article covering Microsoft Windows evolution.',
    descriptionFa: 'دانشنامه آزاد با پوسته Vector سال ۲۰۱۰ و مقاله جامع تاریخچه ویندوز.',
    curatorNoteEn: 'Wikipedia launched its famous Vector skin in 2010, bringing cleaner tabs, search-on-right, and legible serif headings.',
    curatorNoteFa: 'ویکی‌پدیا در ۲۰۱۰ پوسته معروف Vector را معرفی کرد که خوانایی وب آموزشی را متحول ساخت.',
    techStack: 'MediaWiki · HTML5 · TLS 1.2',
    ssl: { issuedTo: '*.wikipedia.org', issuedBy: 'DigiCert Global CA', protocol: 'TLS 1.2', cipher: 'ECDHE-RSA-AES128-GCM', validPeriod: '2010 – 2014', secure: true },
  },
  {
    id: 'twitter11',
    url: 'https://twitter.com/home',
    title: 'Twitter — 140 Chars (2011)',
    titleFa: 'توییتر ۲۰۱۱ (۱۴۰ کاراکتر + نهنگ خطا)',
    year: '2011',
    eraHint: '8',
    accentHex: '#00ACED',
    keywords: ['twitter', 'x', 'x.com', 'tweet', 'fail whale', '2011', '140'],
    descriptionEn: 'Sky-blue 140-character microblogging timeline with classic Over-Capacity Whale.',
    descriptionFa: 'میکروبلاگ آبی آسمانی با محدودیت ۱۴۰ کاراکتر و نهنگ معروف خطای ظرفیت.',
    curatorNoteEn: 'Early Twitter popularized hashtags, @replies, and the 140-character SMS limit — plus the beloved Fail Whale downtime screen.',
    curatorNoteFa: 'توییتر اولیه با هشتگ، محدودیت ۱۴۰ کاراکتری پیامک و نهنگ خطا (Fail Whale) در تاریخ وب ماندگار شد.',
    techStack: 'Scala · HTML5 · TLS 1.2',
    ssl: { issuedTo: 'twitter.com', issuedBy: 'VeriSign G5', protocol: 'TLS 1.2', cipher: 'ECDHE-ECDSA-AES128-GCM', validPeriod: '2011 – 2015', secure: true },
  },
  {
    id: 'instagram20',
    url: 'https://www.instagram.com/windowsmuseum',
    title: 'Instagram — Visual Feed (2020)',
    titleFa: 'اینستاگرام موزه ویندوز (۲۰۲۰)',
    year: '2020',
    eraHint: '10',
    accentHex: '#E1306C',
    keywords: ['instagram', 'insta', 'photos', 'stories', '2020', 'gallery'],
    descriptionEn: 'Curated photo gallery of iconic Windows desktops, CRT setups & retro hardware.',
    descriptionFa: 'گالری تصویری دسکتاپ‌های ماندگار ویندوز، مانیتورهای CRT و سخت‌افزارهای قدیمی.',
    curatorNoteEn: 'Visual storytelling moved from GeoCities pages to square photo grids, Stories rings, and mobile-first web apps.',
    curatorNoteFa: 'داستان‌گویی تصویری از صفحات GeoCities به فید مربعی و استوری‌های موبایل‌محور منتقل شد.',
    techStack: 'React · GraphQL · TLS 1.3',
    ssl: { issuedTo: '*.instagram.com', issuedBy: 'DigiCert TLS RSA', protocol: 'TLS 1.3', cipher: 'TLS_AES_256_GCM_SHA384', validPeriod: '2020 – 2026', secure: true },
  },
  {
    id: 'github25',
    url: 'https://github.com/RestES098/windows-museum',
    title: 'GitHub — RestES098/windows-museum',
    titleFa: 'مخزن گیت‌هاب موزه ویندوز (RestES098)',
    year: '2025',
    eraHint: '11',
    accentHex: '#238636',
    keywords: ['github', 'repo', 'code', 'git', 'open source', 'restes098', 'museum'],
    descriptionEn: 'Interactive repository view celebrating Windows Museum · Collector\'s Edition architecture.',
    descriptionFa: 'نمای تعاملی مخزن کد و معماری نسخه کلکسیونی موزه ویندوز.',
    curatorNoteEn: 'Modern web collaboration centers on Git repositories, pull requests, TypeScript monorepos, and instant edge deploys.',
    curatorNoteFa: 'همکاری نرم‌افزاری مدرن بر پایه مخازن Git، تایپ‌اسکریپت و انتشار سریع روی شبکه توزیع‌شده بنا شده است.',
    techStack: 'React · TypeScript · Vite · TLS 1.3',
    ssl: { issuedTo: 'github.com', issuedBy: 'Sectigo ECC DV', protocol: 'TLS 1.3', cipher: 'TLS_AES_128_GCM_SHA256', validPeriod: '2025 – 2027', secure: true },
  },
  {
    id: 'aistudio26',
    url: 'https://museum.ai/studio',
    title: 'AI Studio — Curator Copilot (2026)',
    titleFa: 'استودیو هوش مصنوعی موزه (۲۰۲۶)',
    year: '2026',
    eraHint: '11',
    accentHex: '#6366F1',
    keywords: ['ai', 'studio', 'copilot', 'museum.ai', '2026', 'gemini', 'claude'],
    descriptionEn: 'Next-generation 2026 interactive museum assistant & timeline Q&A showcase.',
    descriptionFa: 'دستیار هوشمند موزه نسل ۲۰۲۶ برای پرسش‌وپاسخ درباره ۴۰ سال تاریخ سیستم‌عامل.',
    curatorNoteEn: 'The 2026 web merges deterministic client-side apps with orchestrated multi-model AI tooling right inside the browser.',
    curatorNoteFa: 'وب سال ۲۰۲۶ برنامه‌های سریع سمت کاربر را با ابزارهای هوش مصنوعی چندمدلی در مرورگر ترکیب می‌کند.',
    techStack: 'Fluent 2 · Web Audio · Multi-Model Orchestrator · TLS 1.3',
    ssl: { issuedTo: 'museum.ai', issuedBy: 'Let’s Encrypt ISRG X1', protocol: 'TLS 1.3', cipher: 'TLS_CHACHA20_POLY1305_SHA256', validPeriod: '2026 – 2027', secure: true },
  },
];

export const TAB_GROUP_PALETTE = ['#0EA5E9', '#10B981', '#F59E0B', '#A855F7', '#F43F5E'];

export function getDefaultModernHomeUrl(era: ModernEraId): string {
  switch (era) {
    case 'vista':
      return 'https://www.youtube.com/watch?v=winxp2009';
    case '7':
      return 'https://www.facebook.com/home.php';
    case '8':
      return 'https://en.wikipedia.org/wiki/Microsoft_Windows';
    case '10':
    case '11':
    default:
      return 'about:newtab';
  }
}

export function getModernSiteMeta(id: ModernSiteId): ModernSiteMeta | undefined {
  return MODERN_SITES_CATALOG.find((s) => s.id === id);
}

export function getSslInfoForUrl(url: string, siteId: ModernSiteId): SslCertInfo {
  const meta = getModernSiteMeta(siteId);
  if (meta) return meta.ssl;
  if (url.startsWith('chrome://') || url.startsWith('about:')) {
    return {
      issuedTo: 'Internal Browser Page',
      issuedBy: 'Windows Museum · Collector\'s Edition Engine',
      protocol: 'Local Secure Context',
      cipher: 'None (Zero-Network)',
      validPeriod: '1985 – 2026',
      secure: true,
    };
  }
  return {
    issuedTo: url.replace(/^https?:\/\//, '').split('/')[0] || 'archive.local',
    issuedBy: 'Classic Web Bridge (HTTP)',
    protocol: url.startsWith('https://') ? 'TLS 1.2' : 'HTTP/1.0 (Unencrypted)',
    cipher: url.startsWith('https://') ? 'AES-128-GCM' : 'Plaintext (Historical)',
    validPeriod: '1985 – 2006 Archive',
    secure: url.startsWith('https://'),
  };
}

export interface ResolvedModernRoute {
  url: string;
  siteId: ModernSiteId;
  classicSiteId?: ClassicSiteId;
  query?: string;
  title: string;
  faviconKind: string;
}

export function resolveModernUrl(rawInput: string): ResolvedModernRoute {
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed || lower === 'about:newtab' || lower === 'newtab' || lower === 'edge://newtab') {
    return { url: 'about:newtab', siteId: 'newtab', title: 'New Tab', faviconKind: 'newtab' };
  }
  if (lower === 'chrome://dino' || lower === 'edge://surf' || lower === 'dino') {
    return { url: 'chrome://dino', siteId: 'dino', title: 'Dino Runner', faviconKind: 'dino' };
  }
  if (lower.includes('youtube')) {
    const vMatch = /[?&]v=([a-z0-9]+)/i.exec(trimmed);
    const v = vMatch?.[1] ?? 'winxp2009';
    return {
      url: `https://www.youtube.com/watch?v=${v}`,
      siteId: 'youtube09',
      title: 'YouTube (2009)',
      faviconKind: 'youtube',
    };
  }
  if (lower.includes('facebook') || lower === 'fb') {
    return {
      url: 'https://www.facebook.com/home.php',
      siteId: 'facebook09',
      title: 'Facebook (2009)',
      faviconKind: 'facebook',
    };
  }
  if (lower.includes('wikipedia') || lower === 'wiki') {
    const slugMatch = /\/wiki\/([^?#]+)/i.exec(trimmed);
    const slug = slugMatch?.[1] ?? 'Microsoft_Windows';
    return {
      url: `https://en.wikipedia.org/wiki/${slug}`,
      siteId: 'wikipedia10',
      title: `Wikipedia · ${slug.replace(/_/g, ' ')}`,
      faviconKind: 'wiki',
    };
  }
  if (lower.includes('twitter') || lower === 'x.com') {
    return {
      url: 'https://twitter.com/home',
      siteId: 'twitter11',
      title: 'Twitter (2011)',
      faviconKind: 'twitter',
    };
  }
  if (lower.includes('instagram') || lower === 'insta') {
    return {
      url: 'https://www.instagram.com/windowsmuseum',
      siteId: 'instagram20',
      title: 'Instagram',
      faviconKind: 'instagram',
    };
  }
  if (lower.includes('github')) {
    return {
      url: 'https://github.com/RestES098/windows-museum',
      siteId: 'github25',
      title: 'GitHub · RestES098',
      faviconKind: 'github',
    };
  }
  if (lower.includes('museum.ai') || lower === 'ai' || lower.includes('aistudio')) {
    return {
      url: 'https://museum.ai/studio',
      siteId: 'aistudio26',
      title: 'AI Studio 2026',
      faviconKind: 'ai',
    };
  }

  // Seamless bridge to ALL 7 Phase 4C classic sites!
  const classic = resolveClassicUrl(trimmed);
  if (classic.siteId !== 'dns_error' && classic.siteId !== 'about_blank' && classic.siteId !== 'about_mozilla') {
    const cMeta = CLASSIC_SITES_CATALOG.find((c) => c.id === classic.siteId);
    return {
      url: classic.url,
      siteId: 'classic_bridge',
      classicSiteId: classic.siteId,
      query: classic.query,
      title: cMeta?.title ?? classic.url,
      faviconKind: 'classic',
    };
  }

  // Fallback: perform smart search inside museum catalog
  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      url: `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`,
      siteId: 'classic_bridge',
      classicSiteId: 'google03',
      query: trimmed,
      title: `Search: ${trimmed}`,
      faviconKind: 'classic',
    };
  }

  return { url: trimmed, siteId: 'newtab', title: 'New Tab', faviconKind: 'newtab' };
}

export function getEraCuratorSummary(era: ModernEraId, lang: 'fa' | 'en'): string {
  const isFa = lang === 'fa';
  switch (era) {
    case 'vista':
      return isFa
        ? 'اینترنت اکسپلورر ۷ (۲۰۰۷) نخستین نسخه با تب‌های شیشه‌ای Aero Obsidian، جستجوی فوری و مرکز علاقه‌مندی‌ها بود.'
        : 'Internet Explorer 7 (2007) introduced obsidian Aero Glass tabs, circular Back/Forward orbs & Instant Search.';
    case '7':
      return isFa
        ? 'اینترنت اکسپلورر ۸ (۲۰۰۹) گروه‌بندی رنگی تب‌ها (Color-Coded Tab Grouping) و پنجره‌های شیشه‌ای شفاف را به اوج رساند.'
        : 'Internet Explorer 8 (2009) brought crystal Aero Glass, Color-Coded Tab Groups & Web Slices.';
    case '8':
      return isFa
        ? 'IE 10/11 در ویندوز ۸ با طراحی تخت Metro، گوشه‌های تیز و حالت مطالعه بدون مزاحمت (Reading View) ساخته شد.'
        : 'Metro IE 10/11 embraced razor-sharp zero-radius typography, circular monochrome glyphs & Reading View.';
    case '10':
      return isFa
        ? 'دوره سلطنت کروم و اج در ویندوز ۱۰ با Omnibox یکپارچه، افزونه‌های AdBlock/Dark Reader و پنجره Incognito.'
        : 'Windows 10 ushered in unified Omnibox search, HTTPS SSL inspectors, AdBlock, Dark Reader & Incognito mode.';
    case '11':
    default:
      return isFa
        ? 'اج Fluent 2 در ویندوز ۱۱ با ماده Mica، تب‌های عمودی (Vertical Tabs) و نوار کناری هوشمند موزه عرضه می‌شود.'
        : 'Fluent 2 Edge blends translucent Mica pill tabs, Vertical Tabs & the built-in Museum Curator Sidebar.';
  }
}

export function getDefaultModernBookmarks() {
  return [
    { id: 'mb-yt', title: 'YouTube ’09', url: 'https://www.youtube.com/watch?v=winxp2009' },
    { id: 'mb-fb', title: 'Facebook ’09', url: 'https://www.facebook.com/home.php' },
    { id: 'mb-wiki', title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Microsoft_Windows' },
    { id: 'mb-gh', title: 'GitHub', url: 'https://github.com/RestES098/windows-museum' },
    { id: 'mb-ai', title: 'AI Studio', url: 'https://museum.ai/studio' },
    { id: 'mb-dino', title: 'Dino Game', url: 'chrome://dino' },
    { id: 'mb-google', title: 'Google ’03', url: 'http://www.google.com' },
  ];
}
