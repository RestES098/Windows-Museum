import React, { useEffect, useId, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import type { EraId } from '../kernel/types';
import { XpAvatarSvg } from './xpAvatars';

export interface EraAvatarDef {
  id: string;
  label: string;
  labelFa: string;
  era: EraId;
  accentHex: string;
}

export const ERA_AVATARS: Record<EraId, EraAvatarDef[]> = {
  '1.0': [
    { id: 'cga-pc', label: 'IBM PC', labelFa: 'کامپیوتر CGA', era: '1.0', accentHex: '#00FFFF' },
    { id: 'cga-floppy', label: '5.25" Disk', labelFa: 'فلاپی ۵ اینچ', era: '1.0', accentHex: '#FF55FF' },
    { id: 'cga-term', label: 'DOS Prompt', labelFa: 'ترمینال DOS', era: '1.0', accentHex: '#55FFFF' },
    { id: 'cga-clock', label: 'Analog Clock', labelFa: 'ساعت ویندوز ۱', era: '1.0', accentHex: '#FFFFFF' },
  ],
  '3.1': [
    { id: 'pm-monitor', label: 'VGA Display', labelFa: 'نمایشگر VGA', era: '3.1', accentHex: '#008080' },
    { id: 'pm-disk', label: '3.5" Floppy', labelFa: 'دیسک ProgMan', era: '3.1', accentHex: '#000080' },
    { id: 'pm-cards', label: 'Solitaire', labelFa: 'ورق سالیتر', era: '3.1', accentHex: '#B91C1C' },
    { id: 'pm-key', label: 'Control Key', labelFa: 'کلید کنترل', era: '3.1', accentHex: '#CA8A04' },
  ],
  '95': [
    { id: 'w95-crt', label: 'SVGA CRT', labelFa: 'مانیتور CRT', era: '95', accentHex: '#008080' },
    { id: 'w95-modem', label: '56k Modem', labelFa: 'مودم دایل‌آپ', era: '95', accentHex: '#000080' },
    { id: 'w95-cd', label: 'CD-ROM', labelFa: 'دیسک Shareware', era: '95', accentHex: '#0284C7' },
    { id: 'w95-joy', label: 'Gamepad', labelFa: 'دسته بازی ۹۵', era: '95', accentHex: '#475569' },
    { id: 'w95-star', label: 'Star Folder', labelFa: 'پوشه ستاره‌دار', era: '95', accentHex: '#CA8A04' },
  ],
  xp: [
    { id: 'duck', label: 'Rubber Duck', labelFa: 'اردک زرد', era: 'xp', accentHex: '#0EA5E9' },
    { id: 'knight', label: 'Chess', labelFa: 'اسب شطرنج', era: 'xp', accentHex: '#F97316' },
    { id: 'astronaut', label: 'Astronaut', labelFa: 'فضانورد', era: 'xp', accentHex: '#4F46E5' },
    { id: 'dog', label: 'Dog', labelFa: 'سگ خانگی', era: 'xp', accentHex: '#D97706' },
    { id: 'guitar', label: 'Guitar', labelFa: 'گیتار کلاسیک', era: 'xp', accentHex: '#DC2626' },
    { id: 'soccer', label: 'Soccer', labelFa: 'توپ فوتبال', era: 'xp', accentHex: '#16A34A' },
    { id: 'frog', label: 'Frog', labelFa: 'قورباغه سبز', era: 'xp', accentHex: '#22C55E' },
    { id: 'beach', label: 'Beach', labelFa: 'ساحل آفتابی', era: 'xp', accentHex: '#06B6D4' },
  ],
  vista: [
    { id: 'vista-aurora', label: 'Aurora Gem', labelFa: 'نگین شفق', era: 'vista', accentHex: '#14B8A6' },
    { id: 'vista-leaf', label: 'Emerald Leaf', labelFa: 'برگ زمردی', era: 'vista', accentHex: '#10B981' },
    { id: 'vista-koi', label: 'Koi Wave', labelFa: 'موج آکوآ', era: 'vista', accentHex: '#06B6D4' },
    { id: 'vista-globe', label: 'Glass Globe', labelFa: 'گوی شیشه‌ای', era: 'vista', accentHex: '#2563EB' },
    { id: 'vista-compass', label: 'Aero Compass', labelFa: 'قطب‌نمای آئرو', era: 'vista', accentHex: '#0EA5E9' },
  ],
  '7': [
    { id: 'w7-flower', label: 'Orange Flower', labelFa: 'گل نارنجی ۷', era: '7', accentHex: '#F97316' },
    { id: 'w7-butterfly', label: 'Blue Butterfly', labelFa: 'پروانه آبی', era: '7', accentHex: '#0EA5E9' },
    { id: 'w7-cat', label: 'Aero Cat', labelFa: 'گربه خانگی', era: '7', accentHex: '#F59E0B' },
    { id: 'w7-coffee', label: 'Coffee Cup', labelFa: 'فنجان قهوه', era: '7', accentHex: '#92400E' },
    { id: 'w7-helmet', label: 'Racing Helmet', labelFa: 'کلاه مسابقه', era: '7', accentHex: '#EF4444' },
    { id: 'w7-city', label: 'City Lights', labelFa: 'چراغ‌های شهر', era: '7', accentHex: '#3B82F6' },
  ],
  '8': [
    { id: 'w8-teal', label: 'Metro Teal', labelFa: 'مترو فیروزه‌ای', era: '8', accentHex: '#00ABA9' },
    { id: 'w8-magenta', label: 'Metro Magenta', labelFa: 'مترو سرخابی', era: '8', accentHex: '#C2185B' },
    { id: 'w8-lime', label: 'Metro Lime', labelFa: 'مترو سبز لیمویی', era: '8', accentHex: '#65A30D' },
    { id: 'w8-orange', label: 'Metro Orange', labelFa: 'مترو نارنجی', era: '8', accentHex: '#EA580C' },
    { id: 'w8-violet', label: 'Metro Violet', labelFa: 'مترو بنفش', era: '8', accentHex: '#603CBA' },
  ],
  '10': [
    { id: 'w10-sky', label: 'Fluent Sky', labelFa: 'آبی ویندوز ۱۰', era: '10', accentHex: '#0078D4' },
    { id: 'w10-cobalt', label: 'Cobalt Ring', labelFa: 'کبالت مدرن', era: '10', accentHex: '#1D4ED8' },
    { id: 'w10-violet', label: 'Violet Halo', labelFa: 'بنفش فلوئنت', era: '10', accentHex: '#7C3AED' },
    { id: 'w10-amber', label: 'Warm Amber', labelFa: 'کهربایی روشن', era: '10', accentHex: '#D97706' },
    { id: 'w10-mint', label: 'Acrylic Mint', labelFa: 'سبز نعنایی', era: '10', accentHex: '#059669' },
    { id: 'w10-slate', label: 'Minimal Slate', labelFa: 'طوسی مینیمال', era: '10', accentHex: '#475569' },
  ],
  '11': [
    { id: 'w11-bloom', label: 'Bloom Orb', labelFa: 'گلبرگ بلوم', era: '11', accentHex: '#38BDF8' },
    { id: 'w11-ribbon', label: 'Ribbon Wave', labelFa: 'موج ابریشمی', era: '11', accentHex: '#6366F1' },
    { id: 'w11-geo', label: 'Soft Geometric', labelFa: 'هندسی فلوئنت ۲', era: '11', accentHex: '#0EA5E9' },
    { id: 'w11-star', label: 'Starlight Mica', labelFa: 'درخشش میکا', era: '11', accentHex: '#A855F7' },
    { id: 'w11-mono', label: 'User Monogram', labelFa: 'مونوگرام کاربر', era: '11', accentHex: '#2563EB' },
  ],
};

export interface UserProfileState {
  displayName: string;
  computerName: string;
  bio: string;
  eraAvatars: Record<EraId, string>;
}

export const PROFILE_STORAGE_KEY = 'win_sim_profile_v1';
export const PROFILE_UPDATED_EVENT = 'wes:profile-updated';

const DEFAULT_ERA_AVATARS: Record<EraId, string> = {
  '1.0': 'cga-pc',
  '3.1': 'pm-monitor',
  '95': 'w95-crt',
  xp: 'knight',
  vista: 'vista-aurora',
  '7': 'w7-butterfly',
  '8': 'w8-teal',
  '10': 'w10-sky',
  '11': 'w11-bloom',
};

export function getDefaultUserProfile(lang: 'fa' | 'en' = 'fa'): UserProfileState {
  return {
    displayName: lang === 'fa' ? 'کاربر' : 'Explorer',
    computerName: 'RETRO-PC',
    bio: '',
    eraAvatars: { ...DEFAULT_ERA_AVATARS },
  };
}

export function resolveEraAvatar(era: EraId, avatarId?: string): EraAvatarDef {
  const list = ERA_AVATARS[era];
  return list.find((a) => a.id === avatarId) ?? list[0];
}

export function loadUserProfile(): UserProfileState {
  const lang = useRealismStore.getState().lang;
  const fallback = getDefaultUserProfile(lang);
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserProfileState>;
    const mergedAvatars: Record<EraId, string> = {
      ...DEFAULT_ERA_AVATARS,
      ...(parsed.eraAvatars ?? {}),
    };
    return {
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName
          : fallback.displayName,
      computerName:
        typeof parsed.computerName === 'string' && parsed.computerName.trim()
          ? parsed.computerName
          : fallback.computerName,
      bio: typeof parsed.bio === 'string' ? parsed.bio : '',
      eraAvatars: mergedAvatars,
    };
  } catch {
    return fallback;
  }
}

export function saveUserProfile(patch: Partial<UserProfileState>): UserProfileState {
  const current = loadUserProfile();
  const next: UserProfileState = {
    displayName:
      patch.displayName !== undefined ? patch.displayName.trim() || 'Explorer' : current.displayName,
    computerName:
      patch.computerName !== undefined
        ? patch.computerName.trim().toUpperCase() || 'RETRO-PC'
        : current.computerName,
    bio: patch.bio !== undefined ? patch.bio.slice(0, 96) : current.bio,
    eraAvatars: {
      ...current.eraAvatars,
      ...(patch.eraAvatars ?? {}),
    },
  };
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  useRealismStore.getState().setUserName(next.displayName);
  if (patch.eraAvatars?.xp) {
    useRealismStore.getState().setUserAvatarId(patch.eraAvatars.xp);
  }
  window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail: next }));
  return next;
}

export function useUserProfile(): UserProfileState {
  const [profile, setProfile] = useState<UserProfileState>(() => loadUserProfile());
  const storeName = useRealismStore((s) => s.userName);

  useEffect(() => {
    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<UserProfileState>).detail;
      if (detail) setProfile(detail);
      else setProfile(loadUserProfile());
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    if (storeName && storeName !== profile.displayName) {
      setProfile((cur) => ({ ...cur, displayName: storeName }));
    }
  }, [storeName, profile.displayName]);

  return profile;
}

const el = React.createElement;

export const EraAvatarSvg: React.FC<{
  era: EraId;
  avatarId?: string;
  size?: number;
  displayName?: string;
  className?: string;
}> = ({ era, avatarId, size = 44, displayName = 'U', className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const chosen = resolveEraAvatar(era, avatarId);

  // Classic glossy XP tile avatars are strictly restricted to Windows XP
  if (era === 'xp') {
    return el(
      'div',
      {
        className: `inline-flex items-center justify-center rounded-md overflow-hidden shrink-0 ${className}`,
        style: { width: size, height: size },
      },
      el(XpAvatarSvg, { id: chosen.id, size }),
    );
  }

  const gradA = `eraAvA-${uid}`;
  const gradB = `eraAvB-${uid}`;
  const initial = (displayName.trim()[0] || 'U').toUpperCase();

  if (era === '1.0') {
    const glyph = (() => {
      switch (chosen.id) {
        case 'cga-floppy':
          return el(
            'g',
            null,
            el('rect', { x: 10, y: 10, width: 28, height: 28, fill: '#FF55FF', stroke: '#FFFFFF', strokeWidth: 2 }),
            el('rect', { x: 16, y: 12, width: 16, height: 9, fill: '#FFFFFF' }),
            el('circle', { cx: 24, cy: 29, r: 4, fill: '#000000', stroke: '#FFFFFF', strokeWidth: 1.5 }),
          );
        case 'cga-term':
          return el(
            'g',
            null,
            el('rect', { x: 7, y: 10, width: 34, height: 28, fill: '#000000', stroke: '#55FFFF', strokeWidth: 2 }),
            el('text', { x: 12, y: 26, fill: '#55FFFF', fontSize: 11, fontFamily: 'monospace', fontWeight: 'bold' }, 'C:\\>'),
            el('rect', { x: 32, y: 20, width: 5, height: 8, fill: '#FF55FF' }),
          );
        case 'cga-clock':
          return el(
            'g',
            null,
            el('circle', { cx: 24, cy: 24, r: 15, fill: '#FFFFFF', stroke: '#000000', strokeWidth: 2 }),
            el('path', { d: 'M24 14 V24 L31 27', stroke: '#0000AA', strokeWidth: 2.5, fill: 'none' }),
          );
        case 'cga-pc':
        default:
          return el(
            'g',
            null,
            el('rect', { x: 10, y: 9, width: 28, height: 20, fill: '#00AAAA', stroke: '#FFFFFF', strokeWidth: 2 }),
            el('rect', { x: 14, y: 13, width: 20, height: 12, fill: '#000000' }),
            el('rect', { x: 8, y: 31, width: 32, height: 7, fill: '#FFFFFF', stroke: '#000000', strokeWidth: 1.5 }),
          );
      }
    })();

    return el(
      'svg',
      { width: size, height: size, viewBox: '0 0 48 48', className: `shrink-0 ${className}`, 'aria-hidden': true },
      el('rect', { x: 1, y: 1, width: 46, height: 46, fill: '#0000AA', stroke: '#55FFFF', strokeWidth: 2 }),
      glyph,
    );
  }

  if (era === '3.1') {
    const inner = (() => {
      switch (chosen.id) {
        case 'pm-disk':
          return el(
            'g',
            null,
            el('rect', { x: 11, y: 10, width: 26, height: 28, fill: '#1D4ED8', stroke: '#000000', strokeWidth: 1.5 }),
            el('rect', { x: 15, y: 10, width: 16, height: 9, fill: '#E2E8F0' }),
            el('rect', { x: 15, y: 25, width: 18, height: 13, fill: '#FFFFFF' }),
          );
        case 'pm-cards':
          return el(
            'g',
            null,
            el('rect', { x: 12, y: 11, width: 18, height: 25, fill: '#FFFFFF', stroke: '#000000', strokeWidth: 1.5 }),
            el('rect', { x: 19, y: 14, width: 18, height: 25, fill: '#FFFFFF', stroke: '#000000', strokeWidth: 1.5 }),
            el('path', { d: 'M24 29.8c-0.3 0-0.6-0.1-0.8-0.3-2.6-2.3-4.7-4.2-4.7-6.3 0-1.7 1.3-3 2.9-3 1 0 1.9 0.5 2.6 1.3 0.7-0.8 1.6-1.3 2.6-1.3 1.6 0 2.9 1.3 2.9 3 0 2.1-2.1 4-4.7 6.3-0.2 0.2-0.5 0.3-0.8 0.3z', fill: '#DC2626' }),
          );
        case 'pm-key':
          return el(
            'g',
            null,
            el('circle', { cx: 18, cy: 20, r: 7, fill: '#FACC15', stroke: '#000000', strokeWidth: 1.5 }),
            el('circle', { cx: 18, cy: 20, r: 2.5, fill: '#C0C0C0' }),
            el('path', { d: 'M24 23 L37 35 M32 30 L36 27 M35 33 L39 30', stroke: '#FACC15', strokeWidth: 3, strokeLinecap: 'square' }),
          );
        case 'pm-monitor':
        default:
          return el(
            'g',
            null,
            el('rect', { x: 10, y: 10, width: 28, height: 21, fill: '#008080', stroke: '#000000', strokeWidth: 1.6 }),
            el('rect', { x: 13, y: 13, width: 22, height: 15, fill: '#000080' }),
            el('rect', { x: 18, y: 32, width: 12, height: 5, fill: '#808080', stroke: '#000000', strokeWidth: 1 }),
          );
      }
    })();

    return el(
      'svg',
      { width: size, height: size, viewBox: '0 0 48 48', className: `shrink-0 ${className}`, 'aria-hidden': true },
      el('rect', { x: 1, y: 1, width: 46, height: 46, fill: '#C0C0C0', stroke: '#000000', strokeWidth: 2 }),
      el('path', { d: 'M3 45 V3 H45', fill: 'none', stroke: '#FFFFFF', strokeWidth: 2 }),
      el('path', { d: 'M45 3 V45 H3', fill: 'none', stroke: '#808080', strokeWidth: 2 }),
      inner,
    );
  }

  if (era === '95') {
    const inner = (() => {
      switch (chosen.id) {
        case 'w95-modem':
          return el(
            'g',
            null,
            el('rect', { x: 9, y: 24, width: 30, height: 11, fill: '#475569', stroke: '#000000', strokeWidth: 1.5 }),
            el('circle', { cx: 15, cy: 29.5, r: 1.8, fill: '#22C55E' }),
            el('circle', { cx: 21, cy: 29.5, r: 1.8, fill: '#FACC15' }),
            el('circle', { cx: 27, cy: 29.5, r: 1.8, fill: '#EF4444' }),
            el('path', { d: 'M17 19 Q24 11 31 19 M20 22 Q24 17 28 22', fill: 'none', stroke: '#000080', strokeWidth: 2 }),
          );
        case 'w95-cd':
          return el(
            'g',
            null,
            el('circle', { cx: 24, cy: 24, r: 14, fill: `url(#${gradA})`, stroke: '#1E293B', strokeWidth: 1.5 }),
            el('path', { d: 'M24 24 L35 15 A14 14 0 0 1 38 24 Z', fill: 'rgba(255,255,255,0.45)' }),
            el('circle', { cx: 24, cy: 24, r: 4.5, fill: '#C0C0C0', stroke: '#1E293B', strokeWidth: 1.2 }),
          );
        case 'w95-joy':
          return el(
            'g',
            null,
            el('rect', { x: 9, y: 18, width: 30, height: 15, rx: 6, fill: '#334155', stroke: '#0F172A', strokeWidth: 1.5 }),
            el('path', { d: 'M16 22 v7 M12.5 25.5 h7', stroke: '#E2E8F0', strokeWidth: 2.2 }),
            el('circle', { cx: 31, cy: 23, r: 2, fill: '#EF4444' }),
            el('circle', { cx: 34, cy: 27, r: 2, fill: '#FACC15' }),
          );
        case 'w95-star':
          return el(
            'g',
            null,
            el('path', { d: 'M9 15 H20 L23 18 H39 V36 H9 Z', fill: '#FACC15', stroke: '#854D0E', strokeWidth: 1.5 }),
            el('polygon', { points: '24,20 26,25 31,25 27,28 28.5,33 24,30 19.5,33 21,28 17,25 22,25', fill: '#FFFFFF' }),
          );
        case 'w95-crt':
        default:
          return el(
            'g',
            null,
            el('rect', { x: 10, y: 10, width: 28, height: 21, fill: '#E2E8F0', stroke: '#0F172A', strokeWidth: 1.5 }),
            el('rect', { x: 13, y: 13, width: 22, height: 15, fill: '#008080' }),
            el('rect', { x: 8, y: 33, width: 32, height: 6, fill: '#CBD5E1', stroke: '#0F172A', strokeWidth: 1.2 }),
          );
      }
    })();

    return el(
      'svg',
      { width: size, height: size, viewBox: '0 0 48 48', className: `shrink-0 ${className}`, 'aria-hidden': true },
      el(
        'defs',
        null,
        el(
          'linearGradient',
          { id: gradA, x1: '0', y1: '0', x2: '1', y2: '1' },
          el('stop', { offset: '0%', stopColor: '#BAE6FD' }),
          el('stop', { offset: '50%', stopColor: '#FDE047' }),
          el('stop', { offset: '100%', stopColor: '#C084FC' }),
        ),
      ),
      el('rect', { x: 1, y: 1, width: 46, height: 46, fill: '#C0C0C0', stroke: '#000000', strokeWidth: 1.5 }),
      el('path', { d: 'M2.5 45.5 V2.5 H45.5', fill: 'none', stroke: '#FFFFFF', strokeWidth: 2 }),
      inner,
    );
  }

  if (era === 'vista') {
    const inner = (() => {
      switch (chosen.id) {
        case 'vista-leaf':
          return el('path', { d: 'M14 34 C14 18 24 12 36 12 C34 26 28 36 14 34 Z M14 34 L30 18', fill: '#34D399', stroke: '#ECFDF5', strokeWidth: 1.5 });
        case 'vista-koi':
          return el(
            'g',
            null,
            el('path', { d: 'M10 28 Q18 19 26 26 T38 22', fill: 'none', stroke: '#38BDF8', strokeWidth: 3.5, strokeLinecap: 'round' }),
            el('circle', { cx: 30, cy: 19, r: 4.5, fill: '#F97316' }),
          );
        case 'vista-globe':
          return el(
            'g',
            null,
            el('circle', { cx: 24, cy: 24, r: 12, fill: '#0EA5E9', stroke: '#E0F2FE', strokeWidth: 1.4 }),
            el('ellipse', { cx: 24, cy: 24, rx: 5.5, ry: 12, fill: 'none', stroke: '#E0F2FE', strokeWidth: 1.1 }),
            el('path', { d: 'M12 24 H36', stroke: '#E0F2FE', strokeWidth: 1.1 }),
          );
        case 'vista-compass':
          return el(
            'g',
            null,
            el('circle', { cx: 24, cy: 24, r: 12, fill: 'none', stroke: '#E0F2FE', strokeWidth: 1.8 }),
            el('polygon', { points: '24,14 28,24 24,34 20,24', fill: '#38BDF8', stroke: '#FFFFFF', strokeWidth: 1 }),
          );
        case 'vista-aurora':
        default:
          return el(
            'g',
            null,
            el('polygon', { points: '24,10 36,24 24,38 12,24', fill: chosen.accentHex, stroke: '#ECFEFF', strokeWidth: 1.5 }),
            el('polygon', { points: '24,14 31,24 24,34 17,24', fill: 'rgba(255,255,255,0.35)' }),
          );
      }
    })();

    return el(
      'svg',
      { width: size, height: size, viewBox: '0 0 48 48', className: `shrink-0 ${className}`, 'aria-hidden': true },
      el(
        'defs',
        null,
        el(
          'linearGradient',
          { id: gradA, x1: '0', y1: '0', x2: '1', y2: '1' },
          el('stop', { offset: '0%', stopColor: '#0F172A' }),
          el('stop', { offset: '100%', stopColor: chosen.accentHex }),
        ),
      ),
      el('rect', { x: 2, y: 2, width: 44, height: 44, rx: 9, fill: `url(#${gradA})`, stroke: '#E2E8F0', strokeWidth: 2 }),
      inner,
      el('path', { d: 'M4 16 Q24 24 44 12 V6 Q44 4 40 4 H8 Q4 4 4 8 Z', fill: 'rgba(255,255,255,0.22)' }),
    );
  }

  if (era === '7') {
    const inner = (() => {
      switch (chosen.id) {
        case 'w7-flower':
          return el(
            'g',
            null,
            el('circle', { cx: 24, cy: 15, r: 5.5, fill: '#FB923C' }),
            el('circle', { cx: 32, cy: 21, r: 5.5, fill: '#F97316' }),
            el('circle', { cx: 29, cy: 30, r: 5.5, fill: '#FB923C' }),
            el('circle', { cx: 19, cy: 30, r: 5.5, fill: '#F97316' }),
            el('circle', { cx: 16, cy: 21, r: 5.5, fill: '#FB923C' }),
            el('circle', { cx: 24, cy: 23.5, r: 4.5, fill: '#FACC15' }),
          );
        case 'w7-cat':
          return el(
            'g',
            null,
            el('polygon', { points: '15,20 17,12 22,18', fill: '#F59E0B' }),
            el('polygon', { points: '33,20 31,12 26,18', fill: '#F59E0B' }),
            el('circle', { cx: 24, cy: 25, r: 9.5, fill: '#FCD34D', stroke: '#92400E', strokeWidth: 1.2 }),
            el('circle', { cx: 20.5, cy: 24, r: 1.4, fill: '#0F172A' }),
            el('circle', { cx: 27.5, cy: 24, r: 1.4, fill: '#0F172A' }),
            el('path', { d: 'M22 28 Q24 30 26 28', fill: 'none', stroke: '#78350F', strokeWidth: 1.3 }),
          );
        case 'w7-coffee':
          return el(
            'g',
            null,
            el('path', { d: 'M14 21 H31 V31 A7 7 0 0 1 17 31 Z', fill: '#FFFFFF', stroke: '#334155', strokeWidth: 1.3 }),
            el('path', { d: 'M31 23 A3.5 3.5 0 0 1 31 29', fill: 'none', stroke: '#FFFFFF', strokeWidth: 2 }),
            el('path', { d: 'M19 16 Q21 13 19 11 M25 16 Q27 13 25 11', fill: 'none', stroke: '#E0F2FE', strokeWidth: 1.6, strokeLinecap: 'round' }),
          );
        case 'w7-helmet':
          return el(
            'g',
            null,
            el('path', { d: 'M13 27 A11 11 0 1 1 35 27 L34 33 H14 Z', fill: '#EF4444', stroke: '#FFFFFF', strokeWidth: 1.4 }),
            el('rect', { x: 22, y: 20, width: 12, height: 6, rx: 2, fill: '#0F172A' }),
          );
        case 'w7-city':
          return el(
            'g',
            null,
            el('rect', { x: 11, y: 20, width: 7, height: 16, fill: '#1E3A8A' }),
            el('rect', { x: 20, y: 14, width: 8, height: 22, fill: '#2563EB' }),
            el('rect', { x: 30, y: 22, width: 7, height: 14, fill: '#1D4ED8' }),
            el('circle', { cx: 24, cy: 19, r: 1.2, fill: '#FDE047' }),
            el('circle', { cx: 24, cy: 24, r: 1.2, fill: '#FDE047' }),
          );
        case 'w7-butterfly':
        default:
          return el(
            'g',
            null,
            el('ellipse', { cx: 18, cy: 21, rx: 6.5, ry: 7.5, fill: '#38BDF8', stroke: '#FFFFFF', strokeWidth: 1.2 }),
            el('ellipse', { cx: 30, cy: 21, rx: 6.5, ry: 7.5, fill: '#38BDF8', stroke: '#FFFFFF', strokeWidth: 1.2 }),
            el('ellipse', { cx: 19, cy: 30, rx: 4.5, ry: 5, fill: '#0284C7', stroke: '#E0F2FE', strokeWidth: 1 }),
            el('ellipse', { cx: 29, cy: 30, rx: 4.5, ry: 5, fill: '#0284C7', stroke: '#E0F2FE', strokeWidth: 1 }),
            el('rect', { x: 23, y: 16, width: 2, height: 17, rx: 1, fill: '#0F172A' }),
          );
      }
    })();

    return el(
      'svg',
      { width: size, height: size, viewBox: '0 0 48 48', className: `shrink-0 ${className}`, 'aria-hidden': true },
      el(
        'defs',
        null,
        el(
          'linearGradient',
          { id: gradA, x1: '0', y1: '0', x2: '0', y2: '1' },
          el('stop', { offset: '0%', stopColor: '#BAE6FD' }),
          el('stop', { offset: '100%', stopColor: '#0C4A6E' }),
        ),
      ),
      el('rect', { x: 2, y: 2, width: 44, height: 44, rx: 8, fill: `url(#${gradA})`, stroke: 'rgba(255,255,255,0.88)', strokeWidth: 2 }),
      inner,
      el('rect', { x: 4, y: 4, width: 40, height: 14, rx: 6, fill: 'rgba(255,255,255,0.2)' }),
    );
  }

  if (era === '8') {
    return el(
      'svg',
      { width: size, height: size, viewBox: '0 0 48 48', className: `shrink-0 ${className}`, 'aria-hidden': true },
      el('rect', { x: 0, y: 0, width: 48, height: 48, rx: 0, fill: chosen.accentHex }),
      el('circle', { cx: 24, cy: 17, r: 7.5, fill: '#FFFFFF' }),
      el('path', { d: 'M11 42 C11 31 37 31 37 42 Z', fill: '#FFFFFF' }),
    );
  }

  if (era === '10') {
    return el(
      'svg',
      { width: size, height: size, viewBox: '0 0 48 48', className: `shrink-0 ${className}`, 'aria-hidden': true },
      el(
        'defs',
        null,
        el(
          'linearGradient',
          { id: gradA, x1: '0', y1: '0', x2: '1', y2: '1' },
          el('stop', { offset: '0%', stopColor: chosen.accentHex }),
          el('stop', { offset: '100%', stopColor: '#0F172A' }),
        ),
      ),
      el('circle', { cx: 24, cy: 24, r: 22, fill: `url(#${gradA})`, stroke: 'rgba(255,255,255,0.45)', strokeWidth: 1.8 }),
      chosen.id === 'w10-slate'
        ? el('text', { x: 24, y: 30, textAnchor: 'middle', fill: '#FFFFFF', fontSize: 18, fontWeight: 'bold', fontFamily: 'Segoe UI, sans-serif' }, initial)
        : el(
            'g',
            null,
            el('circle', { cx: 24, cy: 18, r: 6.5, fill: 'none', stroke: '#FFFFFF', strokeWidth: 2.2 }),
            el('path', { d: 'M13 36 A11 10 0 0 1 35 36', fill: 'none', stroke: '#FFFFFF', strokeWidth: 2.2, strokeLinecap: 'round' }),
          ),
    );
  }

  // Windows 11 — Soft Fluent 2 Pastel / Bloom Circular Avatars
  const w11Inner = (() => {
    switch (chosen.id) {
      case 'w11-ribbon':
        return el('path', { d: 'M10 30 Q20 12 38 22 Q26 36 10 30 Z', fill: 'rgba(255,255,255,0.85)' });
      case 'w11-geo':
        return el(
          'g',
          null,
          el('rect', { x: 14, y: 14, width: 9, height: 9, rx: 2, fill: '#FFFFFF' }),
          el('rect', { x: 25, y: 14, width: 9, height: 9, rx: 2, fill: 'rgba(255,255,255,0.75)' }),
          el('rect', { x: 14, y: 25, width: 9, height: 9, rx: 2, fill: 'rgba(255,255,255,0.75)' }),
          el('rect', { x: 25, y: 25, width: 9, height: 9, rx: 2, fill: '#FFFFFF' }),
        );
      case 'w11-star':
        return el('path', { d: 'M24 10 L27 21 L38 24 L27 27 L24 38 L21 27 L10 24 L21 21 Z', fill: '#FFFFFF' });
      case 'w11-mono':
        return el('text', { x: 24, y: 30, textAnchor: 'middle', fill: '#FFFFFF', fontSize: 18, fontWeight: '700' }, initial);
      case 'w11-bloom':
      default:
        return el(
          'g',
          null,
          el('ellipse', { cx: 24, cy: 20, rx: 7, ry: 10, fill: 'rgba(255,255,255,0.85)' }),
          el('ellipse', { cx: 18, cy: 26, rx: 7, ry: 9, transform: 'rotate(-45 18 26)', fill: 'rgba(255,255,255,0.65)' }),
          el('ellipse', { cx: 30, cy: 26, rx: 7, ry: 9, transform: 'rotate(45 30 26)', fill: 'rgba(255,255,255,0.65)' }),
        );
    }
  })();

  return el(
    'svg',
    { width: size, height: size, viewBox: '0 0 48 48', className: `shrink-0 ${className}`, 'aria-hidden': true },
    el(
      'defs',
      null,
      el(
        'linearGradient',
        { id: gradB, x1: '0', y1: '0', x2: '1', y2: '1' },
        el('stop', { offset: '0%', stopColor: chosen.accentHex }),
        el('stop', { offset: '100%', stopColor: '#1E1B4B' }),
      ),
    ),
    el('circle', { cx: 24, cy: 24, r: 22, fill: `url(#${gradB})`, stroke: 'rgba(255,255,255,0.55)', strokeWidth: 1.8 }),
    w11Inner,
  );
};
