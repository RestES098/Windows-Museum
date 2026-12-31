import { CREATOR_META } from '../config/creatorMeta';
import { ERA_MUSEUM_META } from '../data/featureRegistry';
import type { EraId } from '../kernel/types';

export interface ParsedDeepLink {
  era?: EraId;
  win9xEdition?: '95' | '98';
  win8Edition?: '8' | '8.1';
  lang?: 'fa' | 'en';
  hasExplicitEra: boolean;
}

export const ERA_THEME_COLOR_HEX: Record<EraId, string> = {
  '1.0': '#004F55',
  '3.1': '#006B6B',
  '95': '#008080',
  xp: '#1E5CC7',
  vista: '#14304F',
  '7': '#1B5E9E',
  '8': '#007A9E',
  '10': '#0B3A6A',
  '11': '#0F1B33',
};

const VALID_ERA_MAP: Record<
  string,
  { era: EraId; win9xEdition?: '95' | '98'; win8Edition?: '8' | '8.1' }
> = {
  '1': { era: '1.0' },
  '1.0': { era: '1.0' },
  win1: { era: '1.0' },
  '3.1': { era: '3.1' },
  '31': { era: '3.1' },
  win31: { era: '3.1' },
  '95': { era: '95', win9xEdition: '95' },
  win95: { era: '95', win9xEdition: '95' },
  '98': { era: '95', win9xEdition: '98' },
  '98se': { era: '95', win9xEdition: '98' },
  win98: { era: '95', win9xEdition: '98' },
  xp: { era: 'xp' },
  winxp: { era: 'xp' },
  vista: { era: 'vista' },
  winvista: { era: 'vista' },
  '7': { era: '7' },
  win7: { era: '7' },
  '8': { era: '8', win8Edition: '8.1' },
  '8.0': { era: '8', win8Edition: '8' },
  win8: { era: '8', win8Edition: '8' },
  '8.1': { era: '8', win8Edition: '8.1' },
  win81: { era: '8', win8Edition: '8.1' },
  '10': { era: '10' },
  win10: { era: '10' },
  '11': { era: '11' },
  win11: { era: '11' },
};

export function eraToUrlSlug(
  era: EraId,
  win9xEdition: '95' | '98' = '98',
  win8Edition: '8' | '8.1' = '8.1',
): string {
  if (era === '95') return win9xEdition === '95' ? '95' : '98se';
  if (era === '8') return win8Edition === '8' ? '8.0' : '8.1';
  return era;
}

export function parseInitialDeepLink(): ParsedDeepLink {
  if (typeof window === 'undefined') {
    return { hasExplicitEra: false };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const rawEra = (params.get('era') ?? '').trim().toLowerCase();
    const rawLang = (params.get('lang') ?? '').trim().toLowerCase();

    const mapped = VALID_ERA_MAP[rawEra];
    const lang: 'fa' | 'en' | undefined =
      rawLang === 'fa' || rawLang === 'en' ? rawLang : undefined;

    if (mapped) {
      return {
        era: mapped.era,
        win9xEdition: mapped.win9xEdition,
        win8Edition: mapped.win8Edition,
        lang,
        hasExplicitEra: true,
      };
    }

    return { lang, hasExplicitEra: false };
  } catch {
    return { hasExplicitEra: false };
  }
}

export function syncEraUrlAndChrome(opts: {
  era: EraId;
  win9xEdition: '95' | '98';
  win8Edition: '8' | '8.1';
  lang: 'fa' | 'en';
  updateUrl?: boolean;
}): void {
  if (typeof window === 'undefined') return;
  const { era, win9xEdition, win8Edition, lang, updateUrl = true } = opts;
  const meta = ERA_MUSEUM_META[era] ?? ERA_MUSEUM_META.xp;

  // Dynamic document <title>
  const eraTitle =
    era === '95'
      ? win9xEdition === '95'
        ? lang === 'fa'
          ? 'ویندوز ۹۵'
          : 'Windows 95'
        : lang === 'fa'
          ? 'ویندوز ۹۸ SE'
          : 'Windows 98 SE'
      : era === '8'
        ? win8Edition === '8'
          ? lang === 'fa'
            ? 'ویندوز ۸.۰'
            : 'Windows 8.0'
          : lang === 'fa'
            ? 'ویندوز ۸.۱'
            : 'Windows 8.1'
        : lang === 'fa'
          ? meta.nameFa
          : meta.name;

  document.title =
    lang === 'fa'
      ? `${eraTitle} · ${CREATOR_META.museumNameFa} ${CREATOR_META.versionTagFa}`
      : `${eraTitle} · ${CREATOR_META.museumNameEn} ${CREATOR_META.versionTagEn}`;

  // Dynamic <meta name="theme-color"> for iOS Safari / Android Chrome address bar
  const themeHex = ERA_THEME_COLOR_HEX[era] ?? '#0A0F1E';
  let metaTheme = document.querySelector('meta[name="theme-color"]');
  if (!metaTheme) {
    metaTheme = document.createElement('meta');
    metaTheme.setAttribute('name', 'theme-color');
    document.head.appendChild(metaTheme);
  }
  metaTheme.setAttribute('content', themeHex);

  // Cleanly sync query string via history.replaceState (never pollutes Back button)
  if (updateUrl) {
    try {
      const url = new URL(window.location.href);
      const slug = eraToUrlSlug(era, win9xEdition, win8Edition);
      url.searchParams.set('era', slug);
      url.searchParams.set('lang', lang);
      window.history.replaceState(null, '', url.toString());
    } catch {
      /* ignore sandboxed URL environments */
    }
  }
}

export function buildEraShareUrl(
  era: EraId,
  win9xEdition: '95' | '98' = '98',
  win8Edition: '8' | '8.1' = '8.1',
  lang: 'fa' | 'en' = 'fa',
): string {
  if (typeof window === 'undefined') return '';
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('era', eraToUrlSlug(era, win9xEdition, win8Edition));
    url.searchParams.set('lang', lang);
    url.hash = '';
    return url.toString();
  } catch {
    return window.location.href;
  }
}

export async function copyTextSafely(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback below */
  }

  // Fallback for iOS/Android in-app WebViews and legacy browsers
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'true');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function detectInAppBrowser(): { isInApp: boolean; name: string | null } {
  if (typeof navigator === 'undefined') return { isInApp: false, name: null };
  const ua = navigator.userAgent || '';
  if (/Instagram/i.test(ua)) return { isInApp: true, name: 'Instagram' };
  if (/LinkedInApp/i.test(ua)) return { isInApp: true, name: 'LinkedIn' };
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return { isInApp: true, name: 'Facebook' };
  if (/Telegram/i.test(ua)) return { isInApp: true, name: 'Telegram' };
  if (/Twitter|X-App/i.test(ua)) return { isInApp: true, name: 'X' };
  if (/TikTok|BytedanceWebview|musical_ly/i.test(ua)) return { isInApp: true, name: 'TikTok' };
  return { isInApp: false, name: null };
}

export function shouldUseMobileCompanion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 820;
}
