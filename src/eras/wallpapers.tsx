import React, { useEffect, useState } from 'react';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { useVFS } from '../kernel/vfs';
import { useSystemSettings } from '../system/systemSettingsStore';

export interface WallpaperOption {
  id: string;
  label: string;
  labelFa?: string;
}

export const ERA_WALLPAPERS: Record<EraId, WallpaperOption[]> = {
  '1.0': [
    { id: 'default', label: 'Executive Cyan (CGA)', labelFa: 'فیروزه‌ای CGA' },
    { id: 'royal', label: 'Royal Blue Grid', labelFa: 'شبکه آبی سلطنتی' },
    { id: 'amber', label: 'Amber Monochrome', labelFa: 'مانیتور کهربایی' },
  ],
  '3.1': [
    { id: 'default', label: '(None) Classic Gray', labelFa: 'خاکستری کلاسیک' },
    { id: 'arches', label: 'ARCHES.BMP', labelFa: 'طاق‌های آجری (ARCHES)' },
    { id: 'marble', label: 'CHITZ.BMP Slate', labelFa: 'طرح مورب کلاسیک' },
  ],
  '95': [
    { id: 'default', label: '(None) Classic Teal', labelFa: 'سبزآبی کلاسیک ۹۵' },
    { id: 'clouds', label: 'Windows 95 Clouds', labelFa: 'ابرهای ویندوز ۹۵' },
    { id: 'golden-tiles', label: 'Golden Tiles', labelFa: 'کاشی‌های طلایی ۹۸' },
    { id: 'midnight-grid', label: 'Midnight Grid', labelFa: 'شبکه نئون شبانه' },
    { id: 'circuit', label: 'Inside Your Computer', labelFa: 'برد الکترونیکی Plus!' },
  ],
  xp: [
    { id: 'default', label: 'Bliss (Sonoma Hills)', labelFa: 'دشت سبز Bliss' },
    { id: 'azul', label: 'Azul Horizon', labelFa: 'افق دریایی Azul' },
    { id: 'autumn', label: 'Autumn Woods', labelFa: 'جنگل پاییزی' },
    { id: 'ascent', label: 'Ascent (Moonlit Peak)', labelFa: 'قله شبانه Ascent' },
    { id: 'red-moon-desert', label: 'Red Moon Desert', labelFa: 'کویر ماه سرخ' },
  ],
  vista: [
    { id: 'default', label: 'Vista Aurora', labelFa: 'شفق ویستا (Aurora)' },
    { id: 'harmony', label: 'Windows 7 Harmony', labelFa: 'هارمونی شیشه‌ای' },
    { id: 'nature-dew', label: 'Nature Dew', labelFa: 'شبنم روی برگ' },
    { id: 'deep-ocean', label: 'Deep Ocean', labelFa: 'اعماق اقیانوس' },
    { id: 'obsidian', label: 'Obsidian Ribbons', labelFa: 'روبان‌های ابسیدین' },
  ],
  '7': [
    { id: 'default', label: 'Windows 7 Harmony', labelFa: 'هارمونی ویندوز ۷' },
    { id: 'aurora', label: 'Vista Aurora', labelFa: 'شفق زمردی Aurora' },
    { id: 'nature-dew', label: 'Nature Dew', labelFa: 'قطره شبنم صبحگاهی' },
    { id: 'deep-ocean', label: 'Deep Ocean', labelFa: 'پرتو اعماق اقیانوس' },
    { id: 'landscape', label: 'Misty Mountains', labelFa: 'کوهستان مه‌آلود' },
  ],
  '8': [
    { id: 'daisy', label: 'Win 8 Daisy Flow', labelFa: 'گل‌های سفید ویندوز ۸' },
    { id: 'lines', label: '8.1 Amber Shards', labelFa: 'منشورهای کهربایی ۸.۱' },
    { id: 'teal', label: 'Metro Indigo & Teal', labelFa: 'فیروزه‌ای مترو' },
  ],
  '10': [
    { id: 'default', label: 'Windows 10 Hero Laser', labelFa: 'پرتو لیزری ویندوز ۱۰' },
    { id: 'fluent-light', label: 'Windows 10 Light Hero', labelFa: 'نسخه روشن ویندوز ۱۰' },
    { id: 'polygon', label: 'Cobalt Faceted Mesh', labelFa: 'مش هندسی کبالت' },
  ],
  '11': [
    { id: 'default', label: 'Win 11 Bloom (Adaptive)', labelFa: 'گل فلوئنت ویندوز ۱۱' },
    { id: 'bloom-light', label: 'Win 11 Bloom Light', labelFa: 'Bloom روشن ویندوز ۱۱' },
    { id: 'bloom-dark', label: 'Win 11 Bloom Dark', labelFa: 'Bloom تیره ویندوز ۱۱' },
    { id: 'sunset-ribbon', label: 'Sunset Silk Ribbon', labelFa: 'روبان غروب خورشید' },
    { id: 'motion', label: 'Captured Motion', labelFa: 'حرکت نورانی Teal' },
  ],
};

export const EraWallpaperCanvas: React.FC = () => {
  const era = useSystem((s) => s.era);
  const [eraWallpaperId] = useEraSetting(era, 'ActiveWallpaper', 'default');
  const [customWallpaper] = useSimSetting<string>('CustomWallpaper', '');
  const [themeVariant] = useEraSetting(era, 'ThemeVariant', 'Default');
  const nodes = useVFS((s) => s.nodes);
  const { settings } = useSystemSettings();
  const fitMode = settings.wallpaperFit;

  const [win9xEdition, setWin9xEdition] = useState<'95' | '98'>(() => {
    try {
      return sessionStorage.getItem('wes.win9xEdition') === '95' ? '95' : '98';
    } catch {
      return '98';
    }
  });
  const [win8Edition, setWin8Edition] = useState<'8' | '8.1'>(() => {
    try {
      return sessionStorage.getItem('wes.win8Edition') === '8' ? '8' : '8.1';
    } catch {
      return '8.1';
    }
  });

  useEffect(() => {
    const on9x = (ev: Event) => {
      const next = (ev as CustomEvent<'95' | '98'>).detail;
      if (next === '95' || next === '98') setWin9xEdition(next);
    };
    const on8 = (ev: Event) => {
      const next = (ev as CustomEvent<'8' | '8.1'>).detail;
      if (next === '8' || next === '8.1') setWin8Edition(next);
    };
    window.addEventListener('wes:win9x-edition', on9x);
    window.addEventListener('wes:win8-edition', on8);
    return () => {
      window.removeEventListener('wes:win9x-edition', on9x);
      window.removeEventListener('wes:win8-edition', on8);
    };
  }, []);

  const rawWallpaperId = customWallpaper || eraWallpaperId;
  const wallpaperId =
    era === '95' && rawWallpaperId === 'default'
      ? win9xEdition === '98'
        ? 'clouds'
        : 'default'
      : era === '8' && rawWallpaperId === 'default'
        ? win8Edition === '8.1'
          ? 'lines'
          : 'daisy'
        : rawWallpaperId;

  const imgFitClass =
    fitMode === 'fit'
      ? 'object-contain'
      : fitMode === 'stretch'
        ? 'object-fill'
        : fitMode === 'center'
          ? 'object-none'
          : 'object-cover';

  const eraBackColor =
    era === '1.0'
      ? '#00AAAA'
      : era === '3.1'
        ? '#808080'
        : era === '95'
          ? '#008080'
          : era === 'xp'
            ? '#004E98'
            : era === 'vista' || era === '7'
              ? '#0B1F3A'
              : era === '8'
                ? '#0F172A'
                : era === '10'
                  ? '#0B192C'
                  : '#090D16';

  const renderImg = (src: string) => {
    if (fitMode === 'tile') {
      return (
        <div
          className="absolute inset-0 pointer-events-none select-none"
          style={{
            backgroundColor: eraBackColor,
            backgroundImage: `url("${src}")`,
            backgroundRepeat: 'repeat',
            backgroundSize: '320px 200px',
          }}
        />
      );
    }
    return (
      <div
        className="absolute inset-0 pointer-events-none select-none flex items-center justify-center"
        style={{ backgroundColor: fitMode === 'fit' ? '#0B111C' : eraBackColor }}
      >
        <img
          src={src}
          alt=""
          className={
            fitMode === 'center'
              ? 'w-[68%] h-[68%] object-cover border border-white/15 shadow-2xl pointer-events-none select-none'
              : `w-full h-full ${imgFitClass} pointer-events-none select-none`
          }
        />
      </div>
    );
  };

  if (wallpaperId.startsWith('vfs:')) {
    const nodeId = wallpaperId.slice(4);
    const dataUrl = nodes[nodeId]?.content;
    if (dataUrl && dataUrl.startsWith('data:image/')) {
      return renderImg(dataUrl);
    }
  } else if (wallpaperId.startsWith('data:image/')) {
    return renderImg(wallpaperId);
  }

  if (era === '3.1' && themeVariant === 'Hot Dog Stand' && wallpaperId === 'default') {
    return <div className="absolute inset-0 pointer-events-none" style={{ background: '#FF0000' }} />;
  }

  const svgPreserve: 'none' | 'xMidYMid slice' = fitMode === 'fill' ? 'xMidYMid slice' : 'none';
  const procNode = renderProceduralWallpaper(era, wallpaperId, themeVariant, 'desk', svgPreserve);

  if (fitMode === 'fit') {
    return (
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: '#0B111C' }}
        aria-hidden="true"
      >
        <div className="w-[82%] h-[78%] shadow-2xl overflow-hidden border border-white/10">
          {procNode}
        </div>
      </div>
    );
  }

  if (fitMode === 'stretch') {
    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden" aria-hidden="true">
        {procNode}
      </div>
    );
  }

  if (fitMode === 'tile') {
    return (
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden grid grid-cols-2 grid-rows-2"
        style={{ backgroundColor: eraBackColor }}
        aria-hidden="true"
      >
        {[0, 1, 2, 3].map((k) => (
          <div key={k} className="w-full h-full overflow-hidden border border-black/10">
            {renderProceduralWallpaper(era, wallpaperId, themeVariant, `desk-tile-${k}`, 'none')}
          </div>
        ))}
      </div>
    );
  }

  if (fitMode === 'center') {
    return (
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: eraBackColor }}
        aria-hidden="true"
      >
        <div className="w-[68%] h-[68%] shadow-2xl overflow-hidden border border-white/20">
          {procNode}
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden" aria-hidden="true">
      {renderProceduralWallpaper(era, wallpaperId, themeVariant, 'desk', 'xMidYMid slice')}
    </div>
  );
};

export const EraWallpaperPreview: React.FC<{
  era: EraId;
  wallpaperId: string;
  variant?: string;
  uid?: string;
}> = ({ era, wallpaperId, variant = 'Default', uid = 'prev' }) => (
  <div className="w-full h-full overflow-hidden pointer-events-none" aria-hidden="true">
    {renderProceduralWallpaper(era, wallpaperId, variant, `${uid}-${wallpaperId}`, 'xMidYMid slice')}
  </div>
);

function renderProceduralWallpaper(
  era: EraId,
  id: string,
  variant: string,
  uid: string,
  svgPreserve: 'none' | 'xMidYMid slice' = 'none',
): React.ReactNode {
  switch (era) {
    case '1.0':
      if (id === 'royal') {
        return (
          <div
            className="w-full h-full"
            style={{
              backgroundColor: '#0000AA',
              backgroundImage: 'radial-gradient(#55FFFF 1px, transparent 1px)',
              backgroundSize: '8px 8px',
            }}
          />
        );
      }
      if (id === 'amber') {
        return <div className="w-full h-full" style={{ backgroundColor: '#2B1800' }} />;
      }
      return <div className="w-full h-full" style={{ backgroundColor: '#00AAAA' }} />;

    case '3.1':
      if (id === 'arches') {
        const pid = `${uid}-arches`;
        return (
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id={pid} width="48" height="32" patternUnits="userSpaceOnUse">
                <rect width="48" height="32" fill="#808080" />
                <path d="M2 32 V14 A10 10 0 0 1 22 14 V32 Z" fill="#404040" stroke="#C0C0C0" strokeWidth="1.5" />
                <path d="M26 32 V14 A10 10 0 0 1 46 14 V32 Z" fill="#404040" stroke="#C0C0C0" strokeWidth="1.5" />
                <line x1="0" y1="2" x2="48" y2="2" stroke="#DFDFDF" strokeWidth="1.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${pid})`} />
          </svg>
        );
      }
      if (id === 'marble') {
        return (
          <div
            className="w-full h-full"
            style={{
              background: 'repeating-linear-gradient(45deg, #64748B 0px, #64748B 12px, #475569 12px, #475569 24px)',
            }}
          />
        );
      }
      return <div className="w-full h-full" style={{ backgroundColor: '#C0C0C0' }} />;

    case '95':
      if (id === 'clouds') {
        const sid = `${uid}-w95sky`;
        const cTop = `${uid}-w95ct`;
        const cSub = `${uid}-w95cs`;
        const blur = `${uid}-w95cb`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={sid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1B56A8" />
                <stop offset="42%" stopColor="#4A8EDB" />
                <stop offset="78%" stopColor="#8CC3F2" />
                <stop offset="100%" stopColor="#CEE7FA" />
              </linearGradient>
              <radialGradient id={cTop} cx="45%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                <stop offset="65%" stopColor="#F2F7FD" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#C4DDF5" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={cSub} cx="52%" cy="68%" r="62%">
                <stop offset="0%" stopColor="#A9C7E8" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#8CB6E0" stopOpacity="0" />
              </radialGradient>
              <filter id={blur} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="16" />
              </filter>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${sid})`} />
            {/* Dreamy Distant Haze Stratus */}
            <g filter={`url(#${blur})`} opacity="0.65">
              <ellipse cx="420" cy="780" rx="520" ry="120" fill="#E6F2FC" />
              <ellipse cx="1220" cy="740" rx="540" ry="135" fill="#DCECF9" />
            </g>
            {/* Layered Volumetric Cumulus Cloud Bank 1 */}
            <g transform="translate(80, 120)">
              <ellipse cx="320" cy="240" rx="260" ry="90" fill={`url(#${cSub})`} />
              <circle cx="195" cy="190" r="105" fill={`url(#${cTop})`} />
              <circle cx="290" cy="145" r="135" fill={`url(#${cTop})`} />
              <circle cx="405" cy="175" r="112" fill={`url(#${cTop})`} />
              <circle cx="495" cy="210" r="85" fill={`url(#${cTop})`} />
              <circle cx="130" cy="215" r="76" fill={`url(#${cTop})`} />
            </g>
            {/* Layered Volumetric Cumulus Cloud Bank 2 */}
            <g transform="translate(820, 70)">
              <ellipse cx="390" cy="250" rx="310" ry="95" fill={`url(#${cSub})`} />
              <circle cx="220" cy="205" r="110" fill={`url(#${cTop})`} />
              <circle cx="345" cy="140" r="155" fill={`url(#${cTop})`} />
              <circle cx="485" cy="170" r="130" fill={`url(#${cTop})`} />
              <circle cx="600" cy="220" r="95" fill={`url(#${cTop})`} />
            </g>
            {/* Foreground Fluffy Sunlit Cloud */}
            <g transform="translate(380, 440)">
              <ellipse cx="420" cy="210" rx="390" ry="110" fill={`url(#${cSub})`} opacity="0.82" />
              <circle cx="190" cy="170" r="115" fill={`url(#${cTop})`} />
              <circle cx="330" cy="115" r="155" fill={`url(#${cTop})`} />
              <circle cx="485" cy="105" r="165" fill={`url(#${cTop})`} />
              <circle cx="635" cy="155" r="125" fill={`url(#${cTop})`} />
              <circle cx="740" cy="195" r="82" fill={`url(#${cTop})`} />
            </g>
          </svg>
        );
      }
      if (id === 'golden-tiles') {
        const pid = `${uid}-gtiles`;
        return (
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id={pid} width="64" height="64" patternUnits="userSpaceOnUse">
                <rect width="64" height="64" fill="#785A28" />
                <polygon points="32,4 60,32 32,60 4,32" fill="#B48A3E" stroke="#FDE68A" strokeWidth="1.5" />
                <polygon points="32,14 50,32 32,50 14,32" fill="#926E2E" stroke="#451A03" strokeWidth="1" />
                <circle cx="32" cy="32" r="4" fill="#FEF3C7" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${pid})`} />
          </svg>
        );
      }
      if (id === 'midnight-grid') {
        const sid = `${uid}-mgrid`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={sid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#05081A" />
                <stop offset="52%" stopColor="#0F172A" />
                <stop offset="54%" stopColor="#0F2942" />
                <stop offset="100%" stopColor="#04121E" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${sid})`} />
            <g fill="#E0F2FE" opacity="0.75">
              <circle cx="220" cy="140" r="2.2" />
              <circle cx="510" cy="95" r="1.8" />
              <circle cx="880" cy="210" r="2.5" />
              <circle cx="1290" cy="120" r="2" />
              <circle cx="1440" cy="270" r="1.8" />
            </g>
            <circle cx="800" cy="460" r="115" fill="#06B6D4" opacity="0.22" />
            <line x1="0" y1="530" x2="1600" y2="530" stroke="#22D3EE" strokeWidth="2.5" />
            {Array.from({ length: 13 }, (_, i) => (
              <line
                key={i}
                x1={800 + (i - 6) * 90}
                y1="530"
                x2={800 + (i - 6) * 280}
                y2="1000"
                stroke="#06B6D4"
                strokeWidth="1.5"
                opacity="0.5"
              />
            ))}
            {[565, 615, 680, 765, 875].map((y) => (
              <line key={y} x1="0" y1={y} x2="1600" y2={y} stroke="#06B6D4" strokeWidth="1.3" opacity="0.45" />
            ))}
          </svg>
        );
      }
      if (id === 'circuit') {
        const pid = `${uid}-pcb`;
        return (
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id={pid} width="80" height="80" patternUnits="userSpaceOnUse">
                <rect width="80" height="80" fill="#0B3B2E" />
                <path d="M10 10 H40 L55 25 V65 M20 70 L35 55 H70" fill="none" stroke="#1E7E62" strokeWidth="2" />
                <circle cx="10" cy="10" r="3" fill="#D4AF37" />
                <circle cx="55" cy="65" r="3" fill="#D4AF37" />
                <circle cx="70" cy="55" r="3" fill="#D4AF37" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${pid})`} />
          </svg>
        );
      }
      return <div className="w-full h-full" style={{ backgroundColor: '#008080' }} />;

    case 'xp': {
      if (id === 'azul') {
        const sky = `${uid}-azul-s`;
        const sea = `${uid}-azul-w`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#023E8A" />
                <stop offset="55%" stopColor="#0096C7" />
                <stop offset="100%" stopColor="#90E0EF" />
              </linearGradient>
              <linearGradient id={sea} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00B4D8" />
                <stop offset="45%" stopColor="#0077B6" />
                <stop offset="100%" stopColor="#03045E" />
              </linearGradient>
            </defs>
            <rect width="1600" height="580" fill={`url(#${sky})`} />
            <rect y="580" width="1600" height="420" fill={`url(#${sea})`} />
            <path d="M0 640 Q420 620 820 645 T1600 630" fill="none" stroke="#CAF0F8" strokeWidth="4" opacity="0.35" />
            <path d="M0 730 Q520 710 1050 740 T1600 725" fill="none" stroke="#90E0EF" strokeWidth="6" opacity="0.25" />
            <path d="M1260 600 Q1380 510 1560 560 L1600 600 Z" fill="#0F5132" opacity="0.85" />
            <ellipse cx="420" cy="240" rx="220" ry="65" fill="#FFFFFF" opacity="0.72" />
          </svg>
        );
      }
      if (id === 'autumn') {
        const bg = `${uid}-aut-bg`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={bg} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7C2D12" />
                <stop offset="50%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#451A03" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${bg})`} />
            <circle cx="800" cy="420" r="240" fill="#FDE68A" opacity="0.28" />
            <path d="M680 1000 L770 540 L830 540 L980 1000 Z" fill="#92400E" opacity="0.85" />
            <g fill="#EA580C" opacity="0.8">
              <circle cx="290" cy="360" r="210" />
              <circle cx="1310" cy="340" r="230" fill="#B91C1C" />
              <circle cx="520" cy="410" r="160" fill="#F59E0B" />
              <circle cx="1090" cy="430" r="170" fill="#D97706" />
            </g>
            {[310, 520, 1080, 1300].map((x) => (
              <rect key={x} x={x - 14} y="420" width="28" height="580" fill="#3B1808" opacity="0.85" />
            ))}
          </svg>
        );
      }
      if (id === 'ascent') {
        const bg = `${uid}-asc-bg`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={bg} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0F172A" />
                <stop offset="55%" stopColor="#1E3A8A" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${bg})`} />
            <circle cx="1220" cy="220" r="78" fill="#E0F2FE" opacity="0.92" />
            <polygon points="0,780 340,420 690,690 1060,340 1600,740 1600,1000 0,1000" fill="#1E293B" />
            <polygon points="0,840 480,540 940,780 1380,480 1600,660 1600,1000 0,1000" fill="#0F172A" />
            <polygon points="1060,340 980,440 1070,425 1135,450" fill="#BAE6FD" opacity="0.8" />
          </svg>
        );
      }
      if (id === 'red-moon-desert') {
        const bg = `${uid}-rmd-bg`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={bg} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1E1B4B" />
                <stop offset="48%" stopColor="#7C2D12" />
                <stop offset="100%" stopColor="#C2410C" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${bg})`} />
            <circle cx="1090" cy="290" r="105" fill="#F97316" opacity="0.9" />
            <circle cx="1090" cy="290" r="145" fill="#EF4444" opacity="0.22" />
            <path d="M0 640 Q420 510 880 650 T1600 580 L1600 1000 L0 1000 Z" fill="#9A3412" />
            <path d="M0 760 Q520 630 1120 790 T1600 710 L1600 1000 L0 1000 Z" fill="#7C2D12" />
          </svg>
        );
      }
      const skyId = `${uid}-xp-sky`;
      const sunId = `${uid}-xp-sun`;
      const cFill = `${uid}-xp-cf`;
      const hbId = `${uid}-xp-hb`;
      const hfId = `${uid}-xp-hf`;
      const hRim = `${uid}-xp-hrim`;
      return (
        <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
          <defs>
            <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1754C8" />
              <stop offset="32%" stopColor="#3B84E8" />
              <stop offset="56%" stopColor="#85C2FF" />
              <stop offset="72%" stopColor="#CDE8FF" />
            </linearGradient>
            <radialGradient id={sunId} cx="26%" cy="22%" r="48%">
              <stop offset="0%" stopColor="#FFFBE0" stopOpacity="0.65" />
              <stop offset="45%" stopColor="#BAE0FF" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={cFill} cx="48%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <stop offset="68%" stopColor="#EDF5FF" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#B8D7F8" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={hbId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6BBF35" />
              <stop offset="45%" stopColor="#4D9B22" />
              <stop offset="100%" stopColor="#2C6913" />
            </linearGradient>
            <linearGradient id={hfId} x1="0.1" y1="0" x2="0.85" y2="1">
              <stop offset="0%" stopColor="#9AE04B" />
              <stop offset="30%" stopColor="#6CC12B" />
              <stop offset="72%" stopColor="#3F8E1A" />
              <stop offset="100%" stopColor="#215B0F" />
            </linearGradient>
            <linearGradient id={hRim} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#D6FA87" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#9BE344" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#4E9E20" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="1600" height="1000" fill={`url(#${skyId})`} />
          <rect width="1600" height="720" fill={`url(#${sunId})`} />
          {/* Billowing Golden-Hour Cumulus Clouds */}
          <g>
            <circle cx="240" cy="255" r="95" fill={`url(#${cFill})`} />
            <circle cx="340" cy="215" r="128" fill={`url(#${cFill})`} />
            <circle cx="455" cy="250" r="98" fill={`url(#${cFill})`} />
            <circle cx="535" cy="280" r="68" fill={`url(#${cFill})`} />
          </g>
          <g opacity="0.95">
            <circle cx="980" cy="215" r="108" fill={`url(#${cFill})`} />
            <circle cx="1115" cy="170" r="150" fill={`url(#${cFill})`} />
            <circle cx="1265" cy="205" r="122" fill={`url(#${cFill})`} />
            <circle cx="1380" cy="255" r="88" fill={`url(#${cFill})`} />
          </g>
          <g opacity="0.72">
            <circle cx="690" cy="370" r="82" fill={`url(#${cFill})`} />
            <circle cx="780" cy="360" r="102" fill={`url(#${cFill})`} />
            <circle cx="880" cy="382" r="76" fill={`url(#${cFill})`} />
          </g>
          {/* Distant Misty Ridge */}
          <path d="M-20 575 Q360 490 790 548 T1620 505 L1620 750 L-20 750 Z" fill="#6398C8" opacity="0.52" />
          {/* Back Emerald Hill */}
          <path d="M-20 625 Q460 445 1060 575 T1620 540 L1620 1000 L-20 1000 Z" fill={`url(#${hbId})`} />
          {/* Foreground Rolling Sonoma Bliss Hill with Sunlight Rim */}
          <path d="M-40 545 Q420 468 910 645 T1640 658 L1640 1000 L-40 1000 Z" fill={`url(#${hfId})`} />
          <path d="M-40 545 Q420 468 910 645 T1640 658" fill="none" stroke={`url(#${hRim})`} strokeWidth="10" />
          {/* Subtle Grass Contour Depth */}
          <path d="M-40 760 Q540 680 1120 820 T1640 785 L1640 1000 L-40 1000 Z" fill="#1D540C" opacity="0.28" />
        </svg>
      );
    }

    case 'vista':
    case '7': {
      const resolvedId =
        id === 'default' ? (era === 'vista' ? 'aurora' : 'harmony') : id;

      if (resolvedId === 'obsidian') {
        return (
          <div
            className="w-full h-full"
            style={{
              background: 'radial-gradient(circle at 70% 30%, #1E293B 0%, #090D16 70%, #000000 100%)',
            }}
          />
        );
      }
      if (resolvedId === 'landscape') {
        const sky = `${uid}-mm-sky`;
        const mist = `${uid}-mm-mist`;
        const lake = `${uid}-mm-lake`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0C244A" />
                <stop offset="42%" stopColor="#2E6DA4" />
                <stop offset="72%" stopColor="#9CD0F5" />
                <stop offset="100%" stopColor="#E6F4FE" />
              </linearGradient>
              <linearGradient id={mist} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0" />
                <stop offset="55%" stopColor="#BAE6FD" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#F0F9FF" stopOpacity="0.82" />
              </linearGradient>
              <linearGradient id={lake} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B6998" />
                <stop offset="45%" stopColor="#1E3A5F" />
                <stop offset="100%" stopColor="#0B192C" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${sky})`} />
            <circle cx="1180" cy="240" r="145" fill="#E0F2FE" opacity="0.24" />
            <circle cx="1180" cy="240" r="64" fill="#FFFFFF" opacity="0.52" />
            {/* Far Alpine Range */}
            <path d="M0 640 L190 420 L340 520 L540 340 L740 495 L980 315 L1210 470 L1410 355 L1600 490 L1600 720 L0 720 Z" fill="#4E7EA8" opacity="0.62" />
            <path d="M540 340 L595 405 L540 392 L495 412 Z M980 315 L1045 385 L978 372 L925 395 Z M1410 355 L1462 415 L1405 402 L1365 418 Z" fill="#F0F9FF" opacity="0.7" />
            {/* Mid Haze */}
            <rect x="0" y="420" width="1600" height="290" fill={`url(#${mist})`} />
            {/* Mid Mountain Ridge */}
            <path d="M0 680 L250 470 L460 610 L690 430 L930 600 L1180 450 L1440 580 L1600 495 L1600 740 L0 740 Z" fill="#234873" opacity="0.88" />
            <path d="M250 470 L300 525 L245 510 L210 532 Z M690 430 L748 492 L684 475 L638 498 Z" fill="#BAE6FD" opacity="0.32" />
            {/* Foreground Pines / Dark Foothills */}
            <path d="M0 720 Q280 610 580 700 T1240 660 T1600 710 L1600 760 L0 760 Z" fill="#10253F" />
            {/* Tranquil Alpine Lake */}
            <rect x="0" y="720" width="1600" height="280" fill={`url(#${lake})`} />
            <path d="M0 740 L1600 740 M180 785 L620 785 M880 770 L1420 770 M320 835 L980 835 M640 890 L1280 890" stroke="#BAE6FD" strokeWidth="2" opacity="0.22" strokeLinecap="round" />
            <ellipse cx="1180" cy="805" rx="115" ry="20" fill="#E0F2FE" opacity="0.16" />
          </svg>
        );
      }
      if (resolvedId === 'nature-dew') {
        const bg = `${uid}-dew-bg`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#064E3B" />
                <stop offset="50%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#022C22" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${bg})`} />
            <circle cx="320" cy="220" r="140" fill="#A7F3D0" opacity="0.16" />
            <circle cx="1280" cy="720" r="180" fill="#6EE7B7" opacity="0.14" />
            <path d="M-40 860 Q720 420 1640 220 L1640 1020 L-40 1020 Z" fill="#047857" opacity="0.82" />
            <path d="M-40 860 Q720 420 1640 220" fill="none" stroke="#A7F3D0" strokeWidth="6" opacity="0.45" />
            {/* Luminous morning water droplets */}
            {[
              { x: 520, y: 540, r: 44 },
              { x: 640, y: 490, r: 24 },
              { x: 930, y: 410, r: 58 },
              { x: 1120, y: 360, r: 28 },
            ].map((d, i) => (
              <g key={i}>
                <circle cx={d.x} cy={d.y} r={d.r} fill="#ECFDF5" fillOpacity="0.28" stroke="#D1FAE5" strokeWidth="2.5" />
                <ellipse cx={d.x - d.r * 0.3} cy={d.y - d.r * 0.3} rx={d.r * 0.25} ry={d.r * 0.14} fill="#FFFFFF" opacity="0.85" />
              </g>
            ))}
          </svg>
        );
      }
      if (resolvedId === 'deep-ocean') {
        const bg = `${uid}-ocean-bg`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={bg} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0284C7" />
                <stop offset="45%" stopColor="#0369A1" />
                <stop offset="100%" stopColor="#020617" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${bg})`} />
            <polygon points="550,0 760,0 420,1000 120,1000" fill="#7DD3FC" opacity="0.16" />
            <polygon points="820,0 1060,0 920,1000 580,1000" fill="#38BDF8" opacity="0.18" />
            <polygon points="1100,0 1280,0 1380,1000 1120,1000" fill="#BAE6FD" opacity="0.12" />
            <circle cx="480" cy="420" r="18" fill="#E0F2FE" opacity="0.35" />
            <circle cx="960" cy="310" r="26" fill="#E0F2FE" opacity="0.28" />
            <circle cx="880" cy="610" r="14" fill="#E0F2FE" opacity="0.3" />
          </svg>
        );
      }
      if (resolvedId === 'aurora' || resolvedId === 'dusk') {
        const bg = `${uid}-vbg`;
        const r1 = `${uid}-vr1`;
        const r2 = `${uid}-vr2`;
        const r3 = `${uid}-vr3`;
        const glow = `${uid}-vglow`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#020D10" />
                <stop offset="45%" stopColor="#06282B" />
                <stop offset="78%" stopColor="#083B3A" />
                <stop offset="100%" stopColor="#031120" />
              </linearGradient>
              <radialGradient id={glow} cx="64%" cy="38%" r="50%">
                <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.45" />
                <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#020D10" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={r1} x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#059669" stopOpacity="0.06" />
                <stop offset="38%" stopColor="#10B981" stopOpacity="0.58" />
                <stop offset="68%" stopColor="#5EEAD4" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0.14" />
              </linearGradient>
              <linearGradient id={r2} x1="0" y1="0.2" x2="1" y2="0.8">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.08" />
                <stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.5" />
                <stop offset="85%" stopColor="#BBF7D0" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#FEF08A" stopOpacity="0.18" />
              </linearGradient>
              <linearGradient id={r3} x1="0" y1="0" x2="1" y2="0.5">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="48%" stopColor="#A7F3D0" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${bg})`} />
            <rect width="1600" height="1000" fill={`url(#${glow})`} />
            <path d="M-120 880 C340 650 740 160 1720 60 L1720 390 C780 440 420 840 -120 1010 Z" fill={`url(#${r1})`} />
            <path d="M-100 660 C420 840 940 180 1720 300 L1720 560 C960 440 460 960 -100 840 Z" fill={`url(#${r2})`} />
            <path d="M-80 790 C420 540 820 260 1680 160" fill="none" stroke={`url(#${r3})`} strokeWidth="5" />
            <path d="M-40 610 C480 740 980 280 1680 390" fill="none" stroke={`url(#${r3})`} strokeWidth="3.5" opacity="0.7" />
            <circle cx="960" cy="290" r="95" fill="#99F6E4" opacity="0.1" />
            <circle cx="620" cy="540" r="65" fill="#34D399" opacity="0.12" />
            <circle cx="1280" cy="220" r="42" fill="#ECFDF5" opacity="0.2" />
          </svg>
        );
      }

      const w7 = `${uid}-w7bg`;
      const w7h = `${uid}-w7h`;
      const w7gl = `${uid}-w7gl`;
      const w7str = `${uid}-w7str`;
      const w7sw = `${uid}-w7sw`;
      const w7p1 = `${uid}-w7p1`;
      const w7p2 = `${uid}-w7p2`;
      const w7p3 = `${uid}-w7p3`;
      const w7p4 = `${uid}-w7p4`;
      return (
        <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
          <defs>
            <radialGradient id={w7} cx="52%" cy="46%" r="74%">
              <stop offset="0%" stopColor="#B8E9FF" />
              <stop offset="28%" stopColor="#4DB5FA" />
              <stop offset="64%" stopColor="#146BC4" />
              <stop offset="100%" stopColor="#05265E" />
            </radialGradient>
            <radialGradient id={w7h} cx="52%" cy="46%" r="36%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
              <stop offset="48%" stopColor="#7DD3FC" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={w7str} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0" />
              <stop offset="45%" stopColor="#E0F2FE" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={w7sw} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id={w7p1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF7A59" />
              <stop offset="55%" stopColor="#F25022" />
              <stop offset="100%" stopColor="#C12B0B" />
            </linearGradient>
            <linearGradient id={w7p2} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#B8E92D" />
              <stop offset="55%" stopColor="#7FBA00" />
              <stop offset="100%" stopColor="#457B00" />
            </linearGradient>
            <linearGradient id={w7p3} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#66D4FF" />
              <stop offset="55%" stopColor="#00A4EF" />
              <stop offset="100%" stopColor="#0066AA" />
            </linearGradient>
            <linearGradient id={w7p4} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFE066" />
              <stop offset="55%" stopColor="#FFB900" />
              <stop offset="100%" stopColor="#C67D00" />
            </linearGradient>
            <filter id={w7gl} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="24" />
            </filter>
          </defs>
          <rect width="1600" height="1000" fill={`url(#${w7})`} />
          {/* Radiant Aero Core Halo */}
          <rect width="1600" height="1000" fill={`url(#${w7h})`} />
          {/* Sweeping Crystal Light Ribbons */}
          <path d="M-80 960 C380 560 720 420 1680 65 L1680 210 C780 520 430 680 -80 1045 Z" fill={`url(#${w7str})`} />
          <path d="M90 1030 C540 630 890 470 1680 230 L1680 345 C940 580 610 740 240 1050 Z" fill={`url(#${w7str})`} opacity="0.72" />
          <path d="M-60 440 C420 620 820 340 1660 640 L1660 715 C840 420 430 695 -60 520 Z" fill={`url(#${w7sw})`} />
          <path d="M-80 950 C360 550 710 415 1680 62" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.52" />
          <path d="M220 995 Q680 545 950 450 T1580 110" fill="none" stroke="#E0F2FE" strokeWidth="3.5" opacity="0.42" />
          {/* Delicate Harmony Botanical Swirl Accents */}
          <g fill="none" stroke="#E0F2FE" strokeWidth="2" opacity="0.28">
            <path d="M180 780 C260 680 390 660 460 710 C510 745 505 815 440 830" />
            <path d="M1390 290 C1300 240 1210 285 1175 355 C1150 405 1178 462 1235 460" />
            <path d="M1480 800 C1340 700 1210 680 1080 760" />
          </g>
          {/* Floating Translucent Glass Bokeh Orbs */}
          <circle cx="490" cy="295" r="76" fill="#E0F2FE" opacity="0.14" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.5" />
          <circle cx="1155" cy="615" r="102" fill="#7DD3FC" opacity="0.15" stroke="#E0F2FE" strokeOpacity="0.18" strokeWidth="1.5" />
          <circle cx="415" cy="690" r="48" fill="#FFFFFF" opacity="0.17" />
          <circle cx="1235" cy="265" r="34" fill="#FFFFFF" opacity="0.24" />
          <circle cx="640" cy="710" r="24" fill="#BAE6FD" opacity="0.3" />
          <circle cx="1015" cy="215" r="18" fill="#FFFFFF" opacity="0.28" />
          {/* Soft Back Glow Behind 3D Harmony Flag */}
          <ellipse cx="830" cy="480" rx="220" ry="175" fill="#E0F2FE" opacity="0.42" filter={`url(#${w7gl})`} />
          {/* Iconic 3D Aero Glass Windows 7 4-Pane Flag */}
          <g transform="translate(720, 360) rotate(-7) scale(1.42)">
            <path d="M0 14 Q36 -2 72 14 V72 Q36 56 0 72 Z" fill={`url(#${w7p1})`} stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="1.6" />
            <path d="M3 16 Q36 2 69 16 V40 Q36 26 3 40 Z" fill="#FFFFFF" opacity="0.32" />
            <path d="M82 14 Q118 30 154 14 V72 Q118 88 82 72 Z" fill={`url(#${w7p2})`} stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="1.6" />
            <path d="M85 16 Q118 31 151 16 V40 Q118 55 85 40 Z" fill="#FFFFFF" opacity="0.3" />
            <path d="M0 82 Q36 66 72 82 V140 Q36 124 0 140 Z" fill={`url(#${w7p3})`} stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="1.6" />
            <path d="M3 84 Q36 70 69 84 V108 Q36 94 3 108 Z" fill="#FFFFFF" opacity="0.28" />
            <path d="M82 82 Q118 98 154 82 V140 Q118 156 82 140 Z" fill={`url(#${w7p4})`} stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="1.6" />
            <path d="M85 84 Q118 99 151 84 V108 Q118 123 85 108 Z" fill="#FFFFFF" opacity="0.3" />
          </g>
        </svg>
      );
    }

    case '8':
      if (id === 'lines') {
        const g1 = `${uid}-w81a`;
        const g2 = `${uid}-w81b`;
        const g3 = `${uid}-w81c`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#B45309" />
                <stop offset="55%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
              <linearGradient id={g2} x1="0" y1="0" x2="0.8" y2="1">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id={g3} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#EC4899" stopOpacity="0.55" />
                <stop offset="65%" stopColor="#EA580C" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#9A3412" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${g1})`} />
            <polygon points="0,0 740,0 410,1000 0,1000" fill="#9A3412" opacity="0.45" />
            <polygon points="620,0 1320,0 950,1000 280,1000" fill={`url(#${g2})`} opacity="0.88" />
            <polygon points="980,0 1600,0 1600,1000 680,1000" fill={`url(#${g3})`} />
            <polygon points="220,1000 840,0 980,0 440,1000" fill="#FFFFFF" opacity="0.16" />
            <polygon points="1040,1000 1480,0 1600,0 1220,1000" fill="#FEF08A" opacity="0.22" />
          </svg>
        );
      }
      if (id === 'teal') {
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <rect width="1600" height="1000" fill="#1E0954" />
            <polygon points="0,0 650,0 320,1000 0,1000" fill="#2B1070" />
            <polygon points="650,0 1200,0 850,1000 320,1000" fill="#3B1A8C" />
            <circle cx="1180" cy="360" r="240" fill="#2D89EF" opacity="0.35" />
            <circle cx="1050" cy="540" r="160" fill="#9333EA" opacity="0.35" />
          </svg>
        );
      }
      // Win 8 Daisy Flow radiant botanical Metro wallpaper (museum-grade SVG)
      {
        const skyId = `${uid}-w8dsky`;
        const sunId = `${uid}-w8dsun`;
        const stemId = `${uid}-w8dstem`;
        const petalId = `${uid}-w8dpet`;
        const petalInId = `${uid}-w8dpetin`;
        const discId = `${uid}-w8ddisc`;
        const softBlur = `${uid}-w8dblur`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={skyId} x1="0" y1="0" x2="0.85" y2="1">
                <stop offset="0%" stopColor="#BAE6FD" />
                <stop offset="28%" stopColor="#22D3EE" />
                <stop offset="68%" stopColor="#0891B2" />
                <stop offset="100%" stopColor="#0E7490" />
              </linearGradient>
              <radialGradient id={sunId} cx="78%" cy="18%" r="48%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
                <stop offset="24%" stopColor="#E0F2FE" stopOpacity="0.52" />
                <stop offset="58%" stopColor="#67E8F9" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#0891B2" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={stemId} x1="0" y1="1" x2="0.5" y2="0">
                <stop offset="0%" stopColor="#065F46" />
                <stop offset="55%" stopColor="#0D9488" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
              <linearGradient id={petalId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="62%" stopColor="#F0F9FF" />
                <stop offset="100%" stopColor="#BAE6FD" />
              </linearGradient>
              <linearGradient id={petalInId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="72%" stopColor="#E0F2FE" />
                <stop offset="100%" stopColor="#7DD3FC" />
              </linearGradient>
              <radialGradient id={discId} cx="38%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#FACC15" />
                <stop offset="82%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#B45309" />
              </radialGradient>
              <filter id={softBlur} x="-35%" y="-35%" width="170%" height="170%">
                <feGaussianBlur stdDeviation="24" />
              </filter>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${skyId})`} />
            <rect width="1600" height="1000" fill={`url(#${sunId})`} />
            {/* Luminous sunlit bokeh circles */}
            <circle cx="1220" cy="210" r="240" fill="#E0F2FE" opacity="0.28" filter={`url(#${softBlur})`} />
            <circle cx="310" cy="260" r="150" fill="#67E8F9" opacity="0.24" filter={`url(#${softBlur})`} />
            <circle cx="1360" cy="720" r="210" fill="#0F766E" opacity="0.32" filter={`url(#${softBlur})`} />
            <circle cx="240" cy="820" r="240" fill="#155E75" opacity="0.4" filter={`url(#${softBlur})`} />
            <g fill="#FFFFFF" opacity="0.18">
              <circle cx="1100" cy="180" r="36" />
              <circle cx="1310" cy="340" r="54" />
              <circle cx="710" cy="160" r="24" />
              <circle cx="430" cy="350" r="42" />
              <circle cx="1040" cy="760" r="28" />
              <circle cx="180" cy="540" r="18" />
            </g>
            {/* Sweeping botanical emerald-teal stems and slender leaves */}
            <g fill="none" stroke={`url(#${stemId})`} strokeLinecap="round">
              <path d="M1140 1050 C1080 840 990 660 950 470" strokeWidth="18" />
              <path d="M410 1050 C455 880 510 740 560 615" strokeWidth="13" opacity="0.92" />
              <path d="M895 1050 C815 900 760 790 735 675" strokeWidth="9" opacity="0.58" />
            </g>
            <g fill={`url(#${stemId})`} opacity="0.82">
              <path d="M1030 780 C1140 705 1295 690 1370 725 C1265 805 1130 820 1030 780 Z" />
              <path d="M990 735 C875 680 785 715 735 790 C845 815 940 790 990 735 Z" opacity="0.85" />
              <path d="M485 835 C380 765 265 775 215 830 C320 885 415 885 485 835 Z" opacity="0.78" />
              <path d="M510 795 C615 755 685 805 710 870 C610 880 545 845 510 795 Z" opacity="0.72" />
            </g>
            {/* Hero Foreground White Daisy */}
            <g transform="translate(950, 455)">
              <circle cx="0" cy="0" r="245" fill="#E0F2FE" opacity="0.2" filter={`url(#${softBlur})`} />
              <g>
                {Array.from({ length: 14 }, (_, i) => (
                  <g key={`o-${i}`} transform={`rotate(${(i * 360) / 14})`}>
                    <path
                      d="M0,-52 C-34,-98 -44,-182 -14,-258 C-4,-274 4,-274 14,-258 C44,-182 34,-98 0,-52 Z"
                      fill={`url(#${petalId})`}
                      stroke="#CFFAFE"
                      strokeWidth="1.5"
                      opacity="0.96"
                    />
                    <path d="M0,-72 L0,-232" stroke="#BAE6FD" strokeWidth="2" opacity="0.45" />
                  </g>
                ))}
              </g>
              <g transform="rotate(12.8)">
                {Array.from({ length: 14 }, (_, i) => (
                  <g key={`m-${i}`} transform={`rotate(${(i * 360) / 14})`}>
                    <path
                      d="M0,-44 C-26,-88 -34,-154 -10,-212 C-3,-224 3,-224 10,-212 C34,-154 26,-88 0,-44 Z"
                      fill={`url(#${petalInId})`}
                      opacity="0.92"
                    />
                  </g>
                ))}
              </g>
              <circle cx="0" cy="0" r="76" fill="#0E7490" opacity="0.18" />
              <circle cx="0" cy="0" r="68" fill={`url(#${discId})`} />
              <g fill="#FEF9C3" opacity="0.72">
                <circle cx="-18" cy="-16" r="6" />
                <circle cx="2" cy="-28" r="5" />
                <circle cx="22" cy="-14" r="4.5" />
                <circle cx="-30" cy="6" r="4.5" />
                <circle cx="-6" cy="4" r="6" />
                <circle cx="18" cy="12" r="5" />
                <circle cx="-16" cy="28" r="4.5" />
                <circle cx="8" cy="30" r="4" />
                <circle cx="-36" cy="-14" r="3.5" />
                <circle cx="34" cy="2" r="3.8" />
              </g>
              <g fill="#9A3412" opacity="0.32">
                <circle cx="-8" cy="-6" r="3" />
                <circle cx="14" cy="-2" r="3" />
                <circle cx="2" cy="18" r="3.5" />
                <circle cx="-22" cy="18" r="3" />
                <circle cx="28" cy="24" r="3" />
                <circle cx="-4" cy="-38" r="3" />
              </g>
            </g>
            {/* Secondary Lower-Left White Daisy */}
            <g transform="translate(565, 610) rotate(-14) scale(0.68)">
              <circle cx="0" cy="0" r="220" fill="#BAE6FD" opacity="0.18" filter={`url(#${softBlur})`} />
              {Array.from({ length: 12 }, (_, i) => (
                <g key={`s-${i}`} transform={`rotate(${i * 30})`}>
                  <path
                    d="M0,-48 C-30,-94 -38,-172 -12,-240 C-4,-254 4,-254 12,-240 C38,-172 30,-94 0,-48 Z"
                    fill={`url(#${petalId})`}
                    stroke="#E0F2FE"
                    strokeWidth="1.5"
                    opacity="0.93"
                  />
                </g>
              ))}
              <g transform="rotate(15)">
                {Array.from({ length: 12 }, (_, i) => (
                  <path
                    key={`si-${i}`}
                    transform={`rotate(${i * 30})`}
                    d="M0,-42 C-24,-80 -30,-138 -9,-190 C-3,-200 3,-200 9,-190 C30,-138 24,-80 0,-42 Z"
                    fill={`url(#${petalInId})`}
                    opacity="0.88"
                  />
                ))}
              </g>
              <circle cx="0" cy="0" r="64" fill={`url(#${discId})`} />
              <g fill="#FEF08A" opacity="0.68">
                <circle cx="-14" cy="-14" r="5" />
                <circle cx="8" cy="-20" r="4.5" />
                <circle cx="-22" cy="8" r="4" />
                <circle cx="4" cy="4" r="5.5" />
                <circle cx="22" cy="10" r="4" />
                <circle cx="-8" cy="24" r="4" />
              </g>
            </g>
            {/* Tiny floating sunlight motes */}
            <g fill="#FFFFFF" opacity="0.55">
              <circle cx="725" cy="300" r="4" />
              <circle cx="1185" cy="380" r="3.2" />
              <circle cx="1290" cy="520" r="4.5" />
              <circle cx="385" cy="465" r="3" />
              <circle cx="830" cy="705" r="3.5" />
            </g>
          </svg>
        );
      }

    case '10':
      if (id === 'fluent-light' || (id === 'default' && variant === 'Light')) {
        const lid = `${uid}-w10l`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={lid} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#CFE8FF" />
                <stop offset="55%" stopColor="#8CC7FF" />
                <stop offset="100%" stopColor="#3B97F2" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${lid})`} />
            <g transform="translate(920, 250)">
              <polygon points="0,70 190,35 190,220 0,220" fill="#FFFFFF" opacity="0.72" />
              <polygon points="210,31 440,-10 440,220 210,220" fill="#E0F2FE" opacity="0.82" />
              <polygon points="0,240 190,240 190,425 0,390" fill="#E0F2FE" opacity="0.82" />
              <polygon points="210,240 440,240 440,470 210,429" fill="#FFFFFF" opacity="0.68" />
            </g>
          </svg>
        );
      }
      if (id === 'polygon') {
        const pf1 = `${uid}-w10pf1`;
        const pf2 = `${uid}-w10pf2`;
        const pf3 = `${uid}-w10pf3`;
        const pf4 = `${uid}-w10pf4`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <linearGradient id={pf1} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0A1935" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </linearGradient>
              <linearGradient id={pf2} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1D4ED8" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
              <linearGradient id={pf3} x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#020B1F" />
                <stop offset="100%" stopColor="#0369A1" />
              </linearGradient>
              <linearGradient id={pf4} x1="0" y1="0" x2="0.8" y2="1">
                <stop offset="0%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#082F49" />
              </linearGradient>
            </defs>
            <rect width="1600" height="1000" fill="#020617" />
            <g stroke="#7DD3FC" strokeOpacity="0.14" strokeWidth="1.5">
              <polygon points="0,0 600,0 420,420 0,350" fill={`url(#${pf1})`} />
              <polygon points="600,0 1200,0 920,480 420,420" fill={`url(#${pf2})`} />
              <polygon points="1200,0 1600,0 1600,520 920,480" fill={`url(#${pf4})`} />
              <polygon points="0,350 420,420 310,1000 0,1000" fill={`url(#${pf3})`} />
              <polygon points="420,420 920,480 760,1000 310,1000" fill={`url(#${pf1})`} />
              <polygon points="920,480 1600,520 1600,1000 760,1000" fill={`url(#${pf3})`} />
              <polygon points="920,480 1200,0 1600,520" fill="#38BDF8" fillOpacity="0.18" />
            </g>
          </svg>
        );
      }
      {
        const hid = `${uid}-w10h`;
        const beam = `${uid}-w10b`;
        const beam2 = `${uid}-w10b2`;
        const pane = `${uid}-w10p`;
        const paneR = `${uid}-w10pr`;
        const smoke = `${uid}-w10sm`;
        const blur = `${uid}-w10bl`;
        const soft = `${uid}-w10sf`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <radialGradient id={hid} cx="71%" cy="48%" r="64%">
                <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.88" />
                <stop offset="22%" stopColor="#0284C7" stopOpacity="0.68" />
                <stop offset="56%" stopColor="#041A3B" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#010712" stopOpacity="1" />
              </radialGradient>
              <linearGradient id={beam} x1="1" y1="0.45" x2="0" y2="0.52">
                <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.6" />
                <stop offset="28%" stopColor="#38BDF8" stopOpacity="0.34" />
                <stop offset="72%" stopColor="#0284C7" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#010712" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={beam2} x1="0.9" y1="0.2" x2="0" y2="0.9">
                <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.5" />
                <stop offset="45%" stopColor="#0EA5E9" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#010712" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={pane} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F0F9FF" />
                <stop offset="35%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#024B8A" />
              </linearGradient>
              <linearGradient id={paneR} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0C4A6E" stopOpacity="0.5" />
                <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#010712" stopOpacity="0.4" />
              </linearGradient>
              <radialGradient id={smoke} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
              </radialGradient>
              <filter id={blur} x="-35%" y="-35%" width="170%" height="170%">
                <feGaussianBlur stdDeviation="30" />
              </filter>
              <filter id={soft} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="10" />
              </filter>
            </defs>
            <rect width="1600" height="1000" fill="#010712" />
            <rect width="1600" height="1000" fill={`url(#${hid})`} />
            {/* Atmospheric Studio Fog Plumes */}
            <ellipse cx="920" cy="540" rx="460" ry="230" fill={`url(#${smoke})`} filter={`url(#${blur})`} />
            <ellipse cx="520" cy="410" rx="340" ry="170" fill={`url(#${smoke})`} opacity="0.65" filter={`url(#${blur})`} />
            {/* Dramatic Volumetric Cyan-Sapphire Laser Light Shafts Streaming From Behind Window */}
            <g filter={`url(#${soft})`}>
              <polygon points="1030,300 -180,-40 -180,220" fill={`url(#${beam})`} />
              <polygon points="1030,490 -180,255 -180,685" fill={`url(#${beam})`} opacity="0.95" />
              <polygon points="1040,670 -120,820 510,1080" fill={`url(#${beam2})`} opacity="0.82" />
              <polygon points="1245,320 1660,120 1660,340" fill={`url(#${beam2})`} opacity="0.45" />
              <polygon points="1250,640 1660,790 1660,980" fill={`url(#${beam2})`} opacity="0.4" />
            </g>
            {/* Sharp Volumetric Laser Core Rays */}
            <polygon points="1030,365 0,210 0,252" fill="#BAE6FD" opacity="0.18" />
            <polygon points="1030,520 0,470 0,530" fill="#E0F2FE" opacity="0.16" />
            <polygon points="1030,615 160,880 265,915" fill="#7DD3FC" opacity="0.14" />
            {/* Intense Studio Bloom Behind Glass Window */}
            <ellipse cx="1145" cy="495" rx="285" ry="270" fill="#38BDF8" opacity="0.34" filter={`url(#${blur})`} />
            {/* 3D Perspective-Angled Translucent Windows 10 Glass Logo + Mullion Reflections */}
            <g transform="translate(918, 232)">
              <polygon points="0,78 190,42 190,235 0,235" fill={`url(#${pane})`} opacity="0.92" stroke="#E0F2FE" strokeOpacity="0.62" strokeWidth="1.8" />
              <polygon points="0,78 190,42 190,235 0,235" fill={`url(#${paneR})`} />
              <polygon points="212,38 455,-8 455,235 212,235" fill={`url(#${pane})`} opacity="0.97" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.8" />
              <polygon points="212,38 455,-8 455,235 212,235" fill={`url(#${paneR})`} />
              <polygon points="0,257 190,257 190,450 0,414" fill={`url(#${pane})`} opacity="0.88" stroke="#BAE6FD" strokeOpacity="0.56" strokeWidth="1.8" />
              <polygon points="212,257 455,257 455,506 212,460" fill={`url(#${pane})`} opacity="0.94" stroke="#E0F2FE" strokeOpacity="0.65" strokeWidth="1.8" />
              {/* Inner Specular Rim Line Along Vertical Center Mullion */}
              <line x1="190" y1="42" x2="190" y2="235" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.68" />
              <line x1="212" y1="38" x2="212" y2="235" stroke="#E0F2FE" strokeWidth="2" opacity="0.58" />
              <line x1="212" y1="257" x2="212" y2="460" stroke="#E0F2FE" strokeWidth="2" opacity="0.52" />
            </g>
            {/* Atmospheric Light Dust Motes */}
            <g fill="#E0F2FE" opacity="0.52">
              <circle cx="420" cy="340" r="2.2" />
              <circle cx="610" cy="255" r="1.8" />
              <circle cx="780" cy="610" r="2.5" />
              <circle cx="515" cy="540" r="1.6" />
              <circle cx="690" cy="410" r="2" />
              <circle cx="340" cy="680" r="1.7" />
              <circle cx="845" cy="295" r="2.4" />
              <circle cx="290" cy="450" r="1.9" />
              <circle cx="570" cy="690" r="1.5" />
            </g>
          </svg>
        );
      }

    case '11':
    default: {
      if (id === 'sunset-ribbon' || id === 'glow') {
        const bg = `${uid}-w11sun`;
        return (
          <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
            <defs>
              <radialGradient id={bg} cx="42%" cy="58%" r="68%">
                <stop offset="0%" stopColor="#F97316" />
                <stop offset="45%" stopColor="#9333EA" />
                <stop offset="100%" stopColor="#1E1B4B" />
              </radialGradient>
            </defs>
            <rect width="1600" height="1000" fill={`url(#${bg})`} />
            <path d="M-80 720 C360 380 860 880 1680 280 L1680 560 C880 960 360 540 -80 880 Z" fill="#FDBA74" opacity="0.35" />
            <path d="M-80 460 C420 740 1040 140 1680 480 L1680 680 C1040 340 420 900 -80 620 Z" fill="#EC4899" opacity="0.3" />
          </svg>
        );
      }
      if (id === 'motion') {
        return (
          <div
            className="w-full h-full"
            style={{
              background: 'radial-gradient(circle at 65% 40%, #2DD4BF 0%, #0284C7 48%, #0F172A 100%)',
            }}
          />
        );
      }
      const isDark = id === 'bloom-dark' ? true : id === 'bloom-light' ? false : variant === 'Dark';
      const bgId = `${uid}-w11bg`;
      const paId = `${uid}-w11pa`;
      const pbId = `${uid}-w11pb`;
      const pcId = `${uid}-w11pc`;
      const pdId = `${uid}-w11pd`;
      const peId = `${uid}-w11pe`;
      const rim = `${uid}-w11rim`;
      const gl = `${uid}-w11gl`;
      return (
        <svg className="w-full h-full" viewBox="0 0 1600 1000" preserveAspectRatio={svgPreserve}>
          <defs>
            <radialGradient id={bgId} cx="50%" cy="48%" r="74%">
              <stop offset="0%" stopColor={isDark ? '#0C235A' : '#EFF6FF'} />
              <stop offset="52%" stopColor={isDark ? '#06122B' : '#D8E9FE'} />
              <stop offset="100%" stopColor={isDark ? '#020612' : '#B6D4FC'} />
            </radialGradient>
            <linearGradient id={paId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isDark ? '#60A5FA' : '#93C5FD'} />
              <stop offset="48%" stopColor={isDark ? '#2563EB' : '#3B82F6'} />
              <stop offset="100%" stopColor={isDark ? '#172554' : '#1E40AF'} />
            </linearGradient>
            <linearGradient id={pbId} x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? '#38BDF8' : '#BAE6FD'} />
              <stop offset="55%" stopColor={isDark ? '#1D4ED8' : '#2563EB'} />
              <stop offset="100%" stopColor={isDark ? '#1E1B4B' : '#1D4ED8'} />
            </linearGradient>
            <linearGradient id={pcId} x1="0.2" y1="1" x2="0.8" y2="0">
              <stop offset="0%" stopColor={isDark ? '#312E81' : '#1E40AF'} />
              <stop offset="52%" stopColor={isDark ? '#3B82F6' : '#60A5FA'} />
              <stop offset="100%" stopColor={isDark ? '#A5B4FC' : '#E0F2FE'} />
            </linearGradient>
            <radialGradient id={pdId} cx="50%" cy="38%" r="60%">
              <stop offset="0%" stopColor={isDark ? '#BFDBFE' : '#FFFFFF'} stopOpacity={isDark ? '0.72' : '0.92'} />
              <stop offset="60%" stopColor={isDark ? '#2563EB' : '#60A5FA'} stopOpacity="0.34" />
              <stop offset="100%" stopColor={isDark ? '#1E3A8A' : '#3B82F6'} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={peId} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor={isDark ? '#0F172A' : '#1D4ED8'} stopOpacity="0.48" />
              <stop offset="100%" stopColor={isDark ? '#60A5FA' : '#EFF6FF'} stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id={rim} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="50%" stopColor={isDark ? '#BFDBFE' : '#FFFFFF'} stopOpacity={isDark ? '0.72' : '0.88'} />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <filter id={gl} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="26" />
            </filter>
          </defs>
          <rect width="1600" height="1000" fill={`url(#${bgId})`} />
          <ellipse cx="800" cy="505" rx="390" ry="285" fill={isDark ? '#1D4ED8' : '#60A5FA'} opacity={isDark ? '0.28' : '0.26'} filter={`url(#${gl})`} />
          {/* Silky Multi-Petal Fluent 2 Folded Satin Glass Sculpture (Bloom) */}
          <g transform="translate(800, 505)">
            <path d="M-380 120 C-305 -255 25 -325 130 -35 C195 130 -45 310 -380 120 Z" fill={`url(#${paId})`} opacity="0.9" />
            <path d="M380 110 C305 -265 -25 -315 -125 -30 C-180 140 50 315 380 110 Z" fill={`url(#${pbId})`} opacity="0.88" />
            <path d="M-205 -285 C-45 -395 205 -305 265 -85 C300 60 90 225 -150 175 C-335 125 -325 -200 -205 -285 Z" fill={`url(#${pcId})`} opacity="0.82" />
            <path d="M-305 200 C-145 335 165 330 315 180 C195 20 -185 10 -305 200 Z" fill={`url(#${paId})`} opacity="0.94" />
            <path d="M-230 145 C-90 245 105 245 235 140 C120 40 -120 45 -230 145 Z" fill={`url(#${peId})`} />
            <path d="M-215 -135 C-65 -280 145 -250 220 -65 C110 50 -110 45 -215 -135 Z" fill={`url(#${pbId})`} opacity="0.92" />
            <path d="M-265 48 C-125 -160 115 -180 265 32 C125 150 -125 160 -265 48 Z" fill={`url(#${pdId})`} />
            <path d="M-248 30 C-112 -152 112 -168 248 22" fill="none" stroke={`url(#${rim})`} strokeWidth="4.2" />
            <path d="M-320 160 C-140 292 150 288 298 156" fill="none" stroke={`url(#${rim})`} strokeWidth="3.2" opacity="0.78" />
            <path d="M-190 -130 C-55 -252 125 -228 205 -60" fill="none" stroke={`url(#${rim})`} strokeWidth="2.4" opacity="0.6" />
          </g>
        </svg>
      );
    }
  }
}
