import type { EraId } from '../../kernel/types';

export interface BrowserTab {
  id: string;
  history: string[];
  idx: number;
}

export interface SiteMeta {
  url: string;
  title: string;
  year: string;
  eraGroup: '90s-early' | '90s-late' | 'xp' | 'vista7' | '8' | 'modern';
  desc: string;
}

export const SITE_CATALOG: SiteMeta[] = [
  {
    url: 'http://info.cern.ch',
    title: 'CERN WorldWideWeb (1991)',
    year: '1991',
    eraGroup: '90s-early',
    desc: 'The very first website on the World Wide Web.',
  },
  {
    url: 'http://home.netscape.com',
    title: 'Netscape Welcome (1994)',
    year: '1994',
    eraGroup: '90s-early',
    desc: 'Classic Netscape Mosaic-era directory and What’s Cool.',
  },
  {
    url: 'http://www.yahoo.com',
    title: 'Yahoo! Portal (1998)',
    year: '1998',
    eraGroup: '90s-late',
    desc: 'Dense 14-category 1998 web directory and top news.',
  },
  {
    url: 'http://www.geocities.com/SiliconValley/98',
    title: 'GeoCities SiliconValley/98',
    year: '1998',
    eraGroup: '90s-late',
    desc: 'Animated Under Construction barriers, LED hit counter & Guestbook.',
  },
  {
    url: 'http://www.msn.com',
    title: 'MSN Classic Portal (1999)',
    year: '1999',
    eraGroup: '90s-late',
    desc: 'Late-90s MSN portal with butterfly logo & Y2K countdown.',
  },
  {
    url: 'http://www.altavista.com',
    title: 'AltaVista Search (1998)',
    year: '1998',
    eraGroup: '90s-late',
    desc: 'Classic pre-Google search engine.',
  },
  {
    url: 'http://www.google.com',
    title: 'Google Search (2003)',
    year: '2003',
    eraGroup: 'xp',
    desc: 'Classic beveled Google Search with I’m Feeling Lucky.',
  },
  {
    url: 'http://www.hotmail.com',
    title: 'MSN Hotmail (2004)',
    year: '2004',
    eraGroup: 'xp',
    desc: 'Classic 2 MB inbox with 2004 chain letters and .pps attachments.',
  },
  {
    url: 'http://www.myspace.com/tom',
    title: 'MySpace — Tom (2005)',
    year: '2005',
    eraGroup: 'xp',
    desc: 'Tom’s Top 8 Friends, Flash music player & comments wall.',
  },
  {
    url: 'http://en.wikipedia.org',
    title: 'Wikipedia MonoBook (2004)',
    year: '2004',
    eraGroup: 'xp',
    desc: 'Classic 2004 encyclopedia article on Microsoft Windows history.',
  },
  {
    url: 'http://www.miniclip.com',
    title: 'Miniclip Arcade (2004)',
    year: '2004',
    eraGroup: 'xp',
    desc: 'Retro Flash arcade games & playable Minesweeper Classic.',
  },
  {
    url: 'http://www.youtube.com',
    title: 'YouTube Broadcast Yourself (2009)',
    year: '2009',
    eraGroup: 'vista7',
    desc: 'Animated 4:3 HyperCam 2 player, 5-star ratings & 2009 comments.',
  },
  {
    url: 'http://www.facebook.com',
    title: 'Facebook Classic Wall (2009)',
    year: '2009',
    eraGroup: 'vista7',
    desc: 'Blue 2009 News Feed, Pokes counter & FarmVille request.',
  },
  {
    url: 'http://www.twitter.com',
    title: 'Twitter + Fail Whale (2009)',
    year: '2009',
    eraGroup: 'vista7',
    desc: '140-char "What are you doing?" box & Over-Capacity Whale.',
  },
  {
    url: 'http://www.bing.com',
    title: 'Bing Decision Engine (2009)',
    year: '2009',
    eraGroup: 'vista7',
    desc: 'Scenic gradient wallpaper with interactive trivia hotspots.',
  },
  {
    url: 'http://metro.msn.com',
    title: 'MSN Metro Tiles (2012)',
    year: '2012',
    eraGroup: '8',
    desc: 'Vibrant flat Metro tile news, weather & tech portal.',
  },
  {
    url: 'edge://newtab',
    title: 'Edge • Web Time Machine',
    year: '2026',
    eraGroup: 'modern',
    desc: 'Fluent New Tab with live universal search & 1991-2026 bookmarks.',
  },
  {
    url: 'https://github.com/windows-evolution-sim',
    title: 'GitHub • windows-evolution-sim',
    year: '2026',
    eraGroup: 'modern',
    desc: 'Open-source repository preview with interactive Star counter.',
  },
];

export function defaultUrlForEra(era: EraId): string {
  if (era === '1.0' || era === '3.1') return 'http://info.cern.ch';
  if (era === '95') return 'http://www.yahoo.com';
  if (era === 'xp') return 'http://www.google.com';
  if (era === 'vista' || era === '7') return 'http://www.youtube.com';
  if (era === '8') return 'http://metro.msn.com';
  return 'edge://newtab';
}

export function getEraBookmarks(era: EraId): SiteMeta[] {
  if (era === '1.0' || era === '3.1') {
    return SITE_CATALOG.filter((s) => s.eraGroup === '90s-early' || s.url === 'http://www.yahoo.com');
  }
  if (era === '95') {
    return SITE_CATALOG.filter((s) => s.eraGroup === '90s-late' || s.eraGroup === '90s-early');
  }
  if (era === 'xp') {
    return SITE_CATALOG.filter((s) => s.eraGroup === 'xp');
  }
  if (era === 'vista' || era === '7') {
    return SITE_CATALOG.filter((s) => s.eraGroup === 'vista7');
  }
  if (era === '8') {
    return SITE_CATALOG.filter((s) => s.eraGroup === '8' || s.eraGroup === 'vista7').slice(0, 5);
  }
  return SITE_CATALOG.filter(
    (s) =>
      s.eraGroup === 'modern' ||
      s.url === 'http://www.yahoo.com' ||
      s.url === 'http://www.google.com' ||
      s.url === 'http://www.youtube.com',
  );
}

export function getSiteTitle(url: string): string {
  const clean = url.trim().toLowerCase().replace(/\/+$/, '');
  const exact = SITE_CATALOG.find((s) => s.url.toLowerCase() === clean);
  if (exact) return exact.title;
  if (clean.includes('cern.ch')) return 'CERN WorldWideWeb (1991)';
  if (clean.includes('netscape')) return 'Netscape Welcome (1994)';
  if (clean.includes('geocities')) return 'GeoCities SiliconValley/98';
  if (clean.includes('yahoo')) return 'Yahoo! Portal (1998)';
  if (clean.includes('msn')) return 'MSN Portal';
  if (clean.includes('altavista')) return 'AltaVista Search (1998)';
  if (clean.includes('google')) return 'Google Search (2003)';
  if (clean.includes('hotmail')) return 'MSN Hotmail (2004)';
  if (clean.includes('myspace')) return 'MySpace — Tom (2005)';
  if (clean.includes('wikipedia')) return 'Wikipedia MonoBook (2004)';
  if (clean.includes('miniclip')) return 'Miniclip Arcade (2004)';
  if (clean.includes('youtube')) return 'YouTube Broadcast Yourself (2009)';
  if (clean.includes('facebook')) return 'Facebook Classic Wall (2009)';
  if (clean.includes('twitter')) return 'Twitter + Fail Whale (2009)';
  if (clean.includes('bing.com')) return 'Bing Decision Engine (2009)';
  if (clean.includes('github.com')) return 'GitHub • windows-evolution-sim';
  if (clean === 'edge://newtab') return 'Edge • Web Time Machine';
  return url.replace(/^https?:\/\//, '');
}

export interface SiteViewportProps {
  url: string;
  era: EraId;
  onNavigate: (url: string) => void;
  visitedUrls: string[];
  reloadSeed: number;
  userName: string;
}
