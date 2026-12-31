import { EraId } from '../kernel/types';
import { EraTokens, win1Tokens } from './win1/tokens';
import { win31Tokens } from './win31/tokens';
import { win95Tokens } from './win95/tokens';
import { winxpTokens } from './winxp/tokens';
import { vistaTokens } from './vista/tokens';
import { win7Tokens } from './win7/tokens';
import { win8Tokens } from './win8/tokens';
import { win10Tokens } from './win10/tokens';
import { win11Tokens } from './win11/tokens';

export const ERA_TOKENS: Record<EraId, EraTokens> = {
  '1.0': win1Tokens,
  '3.1': win31Tokens,
  '95': win95Tokens,
  xp: winxpTokens,
  vista: vistaTokens,
  '7': win7Tokens,
  '8': win8Tokens,
  '10': win10Tokens,
  '11': win11Tokens,
};

export const ERA_THEME_VARIANTS: Record<EraId, string[]> = {
  '1.0': ['Default'],
  '3.1': ['Windows Default', 'Hot Dog Stand'],
  '95': ['Default', 'Brick Plum'],
  xp: ['Luna Blue', 'Olive Green', 'Silver', 'Royale', 'Windows Classic'],
  vista: ['Default'],
  '7': ['Default'],
  '8': ['Default'],
  '10': ['Dark', 'Light'],
  '11': ['Light', 'Dark'],
};

export function resolveEraTokens(era: EraId, variant: string): EraTokens {
  const base = ERA_TOKENS[era];

  if (era === '3.1' && variant === 'Hot Dog Stand') {
    return {
      ...base,
      '--desktop-bg': '#FF0000',
      '--desktop-fg': '#FFFF00',
      '--frame-bg': '#FF0000',
      '--frame-fg': '#FFFFFF',
      '--frame-border': '2px solid #FFFF00',
      '--title-active-bg': '#000000',
      '--title-active-fg': '#FFFFFF',
      '--title-inactive-bg': '#FFFF00',
      '--title-inactive-fg': '#000000',
      '--menu-bg': '#FFFF00',
      '--menu-fg': '#000000',
      '--menu-hover-bg': '#000000',
      '--menu-hover-fg': '#FFFF00',
      '--button-bg': '#FFFF00',
      '--button-fg': '#000000',
      '--button-border': '1px solid #000000',
      '--accent': '#000000',
    };
  }

  if (era === '95' && variant === 'Brick Plum') {
    return {
      ...base,
      '--frame-bg': '#B8A8B0',
      '--taskbar-bg': '#B8A8B0',
      '--menu-bg': '#B8A8B0',
      '--button-bg': '#B8A8B0',
      '--title-active-bg': 'linear-gradient(90deg, #4A1942, #893168)',
      '--accent': '#4A1942',
    };
  }

  if (era === 'xp') {
    if (variant === 'Olive Green') {
      return {
        ...base,
        '--frame-border': '3px solid #6E8446',
        '--title-active-bg': 'linear-gradient(180deg, #A3B878 0%, #768D52 45%, #5E743C 100%)',
        '--title-inactive-bg': 'linear-gradient(180deg, #C2CCA8 0%, #9FA986 100%)',
        '--taskbar-bg': 'linear-gradient(180deg, #98AE72 0%, #768D52 25%, #5C723A 100%)',
        '--accent': '#6E8446',
        '--menu-hover-bg': '#768D52',
      };
    }
    if (variant === 'Silver') {
      return {
        ...base,
        '--frame-bg': '#F2F2F5',
        '--frame-border': '3px solid #7C7D8C',
        '--title-active-bg': 'linear-gradient(180deg, #DCDDE6 0%, #A7A8B5 48%, #838494 100%)',
        '--title-active-fg': '#111827',
        '--title-inactive-bg': 'linear-gradient(180deg, #EAEAF0 0%, #C8C9D4 100%)',
        '--title-inactive-fg': '#4B5563',
        '--taskbar-bg': 'linear-gradient(180deg, #D5D6E0 0%, #A5A6B5 25%, #7D7E8F 100%)',
        '--taskbar-fg': '#111827',
        '--accent': '#6B7280',
      };
    }
    if (variant === 'Royale') {
      return {
        ...base,
        '--frame-bg': '#F3F6FA',
        '--frame-border': '3px solid #1749A6',
        '--title-active-bg': 'linear-gradient(180deg, #528EE3 0%, #255FC4 48%, #1648A8 52%, #2968D4 100%)',
        '--title-active-fg': '#FFFFFF',
        '--title-inactive-bg': 'linear-gradient(180deg, #98B6E4 0%, #7C9ED5 100%)',
        '--title-inactive-fg': '#E2EEFF',
        '--taskbar-bg': 'linear-gradient(180deg, #3A76D8 0%, #1C54B8 48%, #103F9A 52%, #1E5BC4 100%)',
        '--taskbar-fg': '#FFFFFF',
        '--accent': '#1E5BC4',
        '--menu-hover-bg': '#2563C9',
      };
    }
    if (variant === 'Windows Classic') {
      return {
        ...base,
        '--frame-bg': '#D4D0C8',
        '--frame-border': '2px solid #808080',
        '--title-active-bg': 'linear-gradient(90deg, #0A246A 0%, #A6CAF0 100%)',
        '--title-active-fg': '#FFFFFF',
        '--title-inactive-bg': 'linear-gradient(90deg, #808080 0%, #B5B5B5 100%)',
        '--title-inactive-fg': '#D4D0C8',
        '--taskbar-bg': '#D4D0C8',
        '--taskbar-fg': '#000000',
        '--accent': '#0A246A',
        '--menu-hover-bg': '#0A246A',
        '--radius': '0px',
      };
    }
  }

  if (era === '10' && variant === 'Light') {
    return {
      ...base,
      '--taskbar-bg': '#E6E6E6',
      '--taskbar-fg': '#111827',
      '--menu-bg': '#F9F9F9',
      '--menu-fg': '#111827',
      '--menu-hover-bg': '#E2E8F0',
      '--menu-hover-fg': '#111827',
    };
  }

  if (era === '11' && variant === 'Dark') {
    return {
      ...base,
      '--frame-bg': 'rgba(32, 32, 36, 0.94)',
      '--frame-fg': '#F3F4F6',
      '--frame-border': '1px solid rgba(255,255,255,0.14)',
      '--title-active-bg': 'rgba(32, 32, 36, 0.96)',
      '--title-active-fg': '#F9FAFB',
      '--title-inactive-bg': 'rgba(28, 28, 32, 0.88)',
      '--title-inactive-fg': '#9CA3AF',
      '--taskbar-bg': 'rgba(26, 26, 30, 0.84)',
      '--taskbar-fg': '#F9FAFB',
      '--menu-bg': 'rgba(38, 38, 44, 0.96)',
      '--menu-fg': '#F9FAFB',
      '--menu-hover-bg': 'rgba(56, 189, 248, 0.18)',
      '--menu-hover-fg': '#FFFFFF',
      '--button-bg': '#2D2D34',
      '--button-fg': '#F3F4F6',
      '--button-border': '1px solid rgba(255,255,255,0.16)',
      '--accent': '#38BDF8',
    };
  }

  return base;
}
