import type { EraId } from '../kernel/types';

export interface ChronoDockTheme {
  accentHex: string;
  shellRadiusClass: string;
  pillRadiusClass: string;
  capsuleRadiusClass: string;
  shellBg: string;
  shellBorder: string;
  shellShadow: string;
  topSheenCss: string;
  inactivePillBg: string;
  inactivePillBorder: string;
  activePillBgColor: string;
  activePillGradient?: string;
  fontClass: string;
  materialLabel: string;
  hasRevealGlow?: boolean;
  bottomActiveStyle?: 'win10' | 'win11';
}

export function getChronoDockTheme(
  era: EraId,
  opts: { win9xEdition: '95' | '98'; xpVariant: string; darkMode: boolean },
): ChronoDockTheme {
  switch (era) {
    case '1.0':
      return {
        accentHex: '#00E5FF',
        shellRadiusClass: 'rounded-[2px]',
        pillRadiusClass: 'rounded-[2px]',
        capsuleRadiusClass: 'rounded-[2px]',
        shellBg: '#030D14',
        shellBorder: 'rgba(0, 229, 255, 0.5)',
        shellShadow: '0 14px 36px rgba(0, 0, 0, 0.78), inset 0 0 18px rgba(0, 229, 255, 0.08)',
        topSheenCss:
          'repeating-linear-gradient(0deg, rgba(0,229,255,0.06) 0px, rgba(0,229,255,0.06) 1px, transparent 1px, transparent 3px)',
        inactivePillBg: '#061520',
        inactivePillBorder: 'rgba(0, 229, 255, 0.22)',
        activePillBgColor: '#005F73',
        activePillGradient: 'linear-gradient(135deg, #00778F, #032B3A)',
        fontClass: 'font-mono',
        materialLabel: 'CRT Phosphor',
      };

    case '3.1':
      return {
        accentHex: '#14B8A6',
        shellRadiusClass: 'rounded-[3px]',
        pillRadiusClass: 'rounded-[3px]',
        capsuleRadiusClass: 'rounded-[3px]',
        shellBg: '#161F26',
        shellBorder: '#475569',
        shellShadow:
          '0 14px 34px rgba(0, 0, 0, 0.72), inset 1px 1px 0 rgba(255,255,255,0.22), inset -1px -1px 0 rgba(0,0,0,0.65)',
        topSheenCss: 'linear-gradient(180deg, rgba(255,255,255,0.09) 0%, transparent 40%)',
        inactivePillBg: '#1E2933',
        inactivePillBorder: '#3B4A58',
        activePillBgColor: '#0F5252',
        activePillGradient: 'linear-gradient(180deg, #136F6F, #0B3E3E)',
        fontClass: '',
        materialLabel: '3.1 Chisel',
      };

    case '95': {
      const is95 = opts.win9xEdition === '95';
      const accent = is95 ? '#2DD4BF' : '#38BDF8';
      return {
        accentHex: accent,
        shellRadiusClass: 'rounded-[4px]',
        pillRadiusClass: 'rounded-[4px]',
        capsuleRadiusClass: 'rounded-[4px]',
        shellBg: is95 ? '#182226' : '#0B1730',
        shellBorder: is95 ? 'rgba(94, 234, 212, 0.4)' : 'rgba(56, 189, 248, 0.48)',
        shellShadow:
          '0 16px 40px rgba(0, 0, 0, 0.72), inset 1px 1px 0 rgba(255,255,255,0.22), inset -1px -1px 0 rgba(0,0,0,0.6)',
        topSheenCss: is95
          ? 'linear-gradient(90deg, rgba(0,128,128,0.28), rgba(15,23,42,0.1))'
          : 'linear-gradient(90deg, rgba(0,0,128,0.5), rgba(16,132,208,0.35), rgba(0,0,128,0.2))',
        inactivePillBg: is95 ? '#1E2A2F' : '#101E3D',
        inactivePillBorder: is95 ? 'rgba(255,255,255,0.16)' : 'rgba(96,165,250,0.24)',
        activePillBgColor: is95 ? '#005A5A' : '#003C9D',
        activePillGradient: is95
          ? 'linear-gradient(135deg, #007A7A, #093B3B)'
          : 'linear-gradient(90deg, #002D82, #1084D0)',
        fontClass: '',
        materialLabel: is95 ? '95 Classic Bevel' : '98 SE Gradient',
      };
    }

    case 'xp': {
      const isOlive = opts.xpVariant === 'Olive Green';
      const isSilver = opts.xpVariant === 'Silver';
      const accent = isOlive ? '#84CC16' : isSilver ? '#CBD5E1' : '#3B82F6';
      return {
        accentHex: accent,
        shellRadiusClass: 'rounded-xl',
        pillRadiusClass: 'rounded-xl',
        capsuleRadiusClass: 'rounded-xl',
        shellBg: isOlive
          ? 'rgba(26, 36, 18, 0.9)'
          : isSilver
            ? 'rgba(26, 30, 40, 0.9)'
            : 'rgba(11, 24, 56, 0.9)',
        shellBorder: isOlive
          ? 'rgba(163, 230, 53, 0.5)'
          : isSilver
            ? 'rgba(203, 213, 225, 0.5)'
            : 'rgba(96, 165, 250, 0.55)',
        shellShadow: `0 18px 46px rgba(0, 0, 0, 0.68), inset 0 1px 0 rgba(255,255,255,0.45)`,
        topSheenCss: 'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 45%, transparent 50%)',
        inactivePillBg: isOlive ? '#1F2A16' : isSilver ? '#232836' : '#0E1F46',
        inactivePillBorder: 'rgba(255, 255, 255, 0.16)',
        activePillBgColor: isOlive ? '#4D6B1A' : isSilver ? '#475569' : '#1D4ED8',
        activePillGradient: isOlive
          ? 'linear-gradient(180deg, #84A93C 0%, #4A661C 100%)'
          : isSilver
            ? 'linear-gradient(180deg, #94A3B8 0%, #475569 100%)'
            : 'linear-gradient(180deg, #2563EB 0%, #1E40AF 100%)',
        fontClass: '',
        materialLabel: `XP ${opts.xpVariant}`,
      };
    }

    case 'vista':
      return {
        accentHex: '#14B8A6',
        shellRadiusClass: 'rounded-xl',
        pillRadiusClass: 'rounded-lg',
        capsuleRadiusClass: 'rounded-lg',
        shellBg: 'rgba(6, 16, 24, 0.86)',
        shellBorder: 'rgba(94, 234, 212, 0.45)',
        shellShadow:
          '0 20px 52px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255,255,255,0.42), 0 0 24px rgba(20, 184, 166, 0.2)',
        topSheenCss:
          'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(45,212,191,0.08) 42%, transparent 65%)',
        inactivePillBg: '#091822',
        inactivePillBorder: 'rgba(94, 234, 212, 0.2)',
        activePillBgColor: '#0D6B63',
        activePillGradient:
          'linear-gradient(180deg, rgba(45,212,191,0.5) 0%, rgba(13,148,136,0.85) 52%, rgba(15,23,42,0.95) 100%)',
        fontClass: '',
        materialLabel: 'Obsidian Liquid Aero',
      };

    case '7':
      return {
        accentHex: '#38BDF8',
        shellRadiusClass: 'rounded-xl',
        pillRadiusClass: 'rounded-lg',
        capsuleRadiusClass: 'rounded-lg',
        shellBg: 'rgba(8, 22, 46, 0.84)',
        shellBorder: 'rgba(186, 230, 253, 0.48)',
        shellShadow:
          '0 20px 54px rgba(0, 0, 0, 0.68), inset 0 1px 0 rgba(255,255,255,0.55), 0 0 28px rgba(56, 189, 248, 0.24)',
        topSheenCss:
          'linear-gradient(180deg, rgba(224,242,254,0.22) 0%, rgba(56,189,248,0.08) 46%, transparent 52%)',
        inactivePillBg: '#0B1D3B',
        inactivePillBorder: 'rgba(186, 230, 253, 0.22)',
        activePillBgColor: '#0C4A6E',
        activePillGradient:
          'linear-gradient(180deg, rgba(125,211,252,0.45) 0%, rgba(2,132,199,0.85) 55%, rgba(12,74,110,0.95) 100%)',
        fontClass: '',
        materialLabel: 'Aero Crystal Frost',
      };

    case '8':
      return {
        accentHex: '#00ADEF',
        shellRadiusClass: 'rounded-none',
        pillRadiusClass: 'rounded-none',
        capsuleRadiusClass: 'rounded-none',
        shellBg: '#0E121B',
        shellBorder: 'rgba(0, 173, 239, 0.55)',
        shellShadow: '0 14px 36px rgba(0, 0, 0, 0.72)',
        topSheenCss: 'none',
        inactivePillBg: '#161C28',
        inactivePillBorder: 'rgba(255, 255, 255, 0.14)',
        activePillBgColor: '#008299',
        activePillGradient: undefined,
        fontClass: '',
        materialLabel: 'Metro Modern Flat',
      };

    case '10':
      return {
        accentHex: '#0078D6',
        shellRadiusClass: 'rounded-[4px]',
        pillRadiusClass: 'rounded-[3px]',
        capsuleRadiusClass: 'rounded-[4px]',
        shellBg: opts.darkMode ? 'rgba(14, 18, 26, 0.88)' : 'rgba(20, 27, 42, 0.88)',
        shellBorder: 'rgba(255, 255, 255, 0.2)',
        shellShadow: '0 18px 46px rgba(0, 0, 0, 0.68)',
        topSheenCss: 'radial-gradient(ellipse at 50% 0%, rgba(0,120,214,0.18), transparent 70%)',
        inactivePillBg: '#141B29',
        inactivePillBorder: 'rgba(255, 255, 255, 0.12)',
        activePillBgColor: '#0F2E52',
        activePillGradient: 'linear-gradient(180deg, rgba(0,120,214,0.38), rgba(15,46,82,0.95))',
        fontClass: '',
        materialLabel: 'Fluent Acrylic',
        hasRevealGlow: true,
        bottomActiveStyle: 'win10',
      };

    case '11':
    default:
      return {
        accentHex: '#60CDFF',
        shellRadiusClass: 'rounded-2xl',
        pillRadiusClass: 'rounded-xl',
        capsuleRadiusClass: 'rounded-xl',
        shellBg: opts.darkMode ? 'rgba(10, 14, 24, 0.86)' : 'rgba(15, 23, 42, 0.84)',
        shellBorder: 'rgba(96, 205, 255, 0.28)',
        shellShadow:
          '0 22px 56px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255,255,255,0.22)',
        topSheenCss: 'radial-gradient(ellipse at 50% 0%, rgba(96,205,255,0.18), transparent 68%)',
        inactivePillBg: '#0E1628',
        inactivePillBorder: 'rgba(255, 255, 255, 0.11)',
        activePillBgColor: '#132B4C',
        activePillGradient: 'linear-gradient(135deg, rgba(96,205,255,0.25), rgba(19,43,76,0.96))',
        fontClass: '',
        materialLabel: 'Fluent 2 Mica',
        bottomActiveStyle: 'win11',
      };
  }
}
