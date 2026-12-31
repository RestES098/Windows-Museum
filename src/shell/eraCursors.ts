import type { EraId } from '../kernel/types';

export function getEraCursorClass(era: EraId): string {
  switch (era) {
    case '1.0':
      return 'era-cursor-win1';
    case '3.1':
      return 'era-cursor-win31';
    case '95':
      return 'era-cursor-win95';
    case 'xp':
      return 'era-cursor-winxp';
    case 'vista':
      return 'era-cursor-vista';
    case '7':
      return 'era-cursor-win7';
    case '8':
      return 'era-cursor-win8';
    case '10':
      return 'era-cursor-win10';
    case '11':
    default:
      return 'era-cursor-win11';
  }
}

const STYLE_ID = 'wes-era-cursors';

const CSS_RULES = `
/* 1.0 & 3.1: Chunky crisp B&W pixel arrow + B&W pixel hourglass */
.era-cursor-win1,
.era-cursor-win31 {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='24' viewBox='0 0 20 24'%3E%3Cpath d='M1 1 L1 17 L5 13 L8 20 L11 19 L8 12 L14 12 Z' fill='%23ffffff' stroke='%23000000' stroke-width='1.8' stroke-linejoin='miter'/%3E%3C/svg%3E") 1 1, auto;
}
.era-cursor-win1[data-cursor-busy="true"],
.era-cursor-win1[data-cursor-busy="true"] *,
.era-cursor-win31[data-cursor-busy="true"],
.era-cursor-win31[data-cursor-busy="true"] * {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='24' viewBox='0 0 20 24'%3E%3Crect x='3' y='2' width='14' height='2' fill='%23000'/%3E%3Crect x='3' y='20' width='14' height='2' fill='%23000'/%3E%3Cpath d='M5 4 H15 L11 12 L15 20 H5 L9 12 Z' fill='%23ffffff' stroke='%23000000' stroke-width='1.4'/%3E%3Cpath d='M7 18 H13 L10 14 Z' fill='%23000000'/%3E%3C/svg%3E") 10 12, wait !important;
}

/* 95 & 98: Sharp classic white-with-black-outline arrow + pointing pixel hand + hourglass */
.era-cursor-win95,
.era-cursor-win98 {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='24' viewBox='0 0 20 24'%3E%3Cpath d='M1 1 L1 17 L5 13 L8 20 L11 19 L8 12 L14 12 Z' fill='%23ffffff' stroke='%23000000' stroke-width='1.5' stroke-linejoin='miter'/%3E%3C/svg%3E") 1 1, auto;
}
.era-cursor-win95 button,
.era-cursor-win95 a,
.era-cursor-win98 button,
.era-cursor-win98 a {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='24' viewBox='0 0 20 24'%3E%3Cpath d='M7 2 V11 L4.5 9.5 L3 11 L7.5 19 H14.5 L16 11 H11 V2 Z' fill='%23ffffff' stroke='%23000000' stroke-width='1.4'/%3E%3C/svg%3E") 7 2, pointer;
}
.era-cursor-win95[data-cursor-busy="true"],
.era-cursor-win95[data-cursor-busy="true"] *,
.era-cursor-win98[data-cursor-busy="true"],
.era-cursor-win98[data-cursor-busy="true"] * {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='24' viewBox='0 0 20 24'%3E%3Crect x='3' y='2' width='14' height='2' fill='%23000'/%3E%3Crect x='3' y='20' width='14' height='2' fill='%23000'/%3E%3Cpath d='M5 4 H15 L11 12 L15 20 H5 L9 12 Z' fill='%23ffffff' stroke='%23000000' stroke-width='1.2'/%3E%3Cpath d='M7 18 H13 L10 14 Z' fill='%23808080'/%3E%3C/svg%3E") 10 12, wait !important;
}

/* XP: Soft drop-shadow arrow + 3D golden-blue hourglass */
.era-cursor-winxp {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='28' viewBox='0 0 24 28'%3E%3Cpath d='M4 3 L4 21 L8.5 16.5 L12 24.5 L15 23 L11.5 15 L17.5 15 Z' fill='rgba(0,0,0,0.3)'/%3E%3Cpath d='M2 1 L2 19 L6.5 14.5 L10 22.5 L13 21 L9.5 13 L15.5 13 Z' fill='%23ffffff' stroke='%23000000' stroke-width='1.4' stroke-linejoin='round'/%3E%3C/svg%3E") 2 1, auto;
}
.era-cursor-winxp[data-cursor-busy="true"],
.era-cursor-winxp[data-cursor-busy="true"] * {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='28' viewBox='0 0 24 28'%3E%3Crect x='5' y='3' width='14' height='2.5' rx='1' fill='%23d97706' stroke='%23000' stroke-width='1'/%3E%3Crect x='5' y='22.5' width='14' height='2.5' rx='1' fill='%23d97706' stroke='%23000' stroke-width='1'/%3E%3Cpath d='M6.5 5.5 H17.5 L13 14 L17.5 22.5 H6.5 L11 14 Z' fill='%23f8fafc' stroke='%23000000' stroke-width='1.2'/%3E%3Cpath d='M8.5 21 H15.5 L12 16.5 Z' fill='%2360a5fa'/%3E%3C/svg%3E") 12 14, wait !important;
}

/* Vista & 7: Crisp Aero glossy arrow + cyan/teal Aero busy ring */
.era-cursor-vista,
.era-cursor-win7 {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='28' viewBox='0 0 24 28'%3E%3Cdefs%3E%3ClinearGradient id='ag' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23ffffff'/%3E%3Cstop offset='1' stop-color='%23dbeafe'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M3.5 2.5 L3.5 20.5 L8 16 L11.5 24 L14.5 22.5 L11 14.5 L17 14.5 Z' fill='rgba(0,0,0,0.22)'/%3E%3Cpath d='M2 1 L2 19 L6.5 14.5 L10 22.5 L13 21 L9.5 13 L15.5 13 Z' fill='url(%23ag)' stroke='%231e293b' stroke-width='1.2' stroke-linejoin='round'/%3E%3C/svg%3E") 2 1, auto;
}
.era-cursor-vista[data-cursor-busy="true"],
.era-cursor-vista[data-cursor-busy="true"] *,
.era-cursor-win7[data-cursor-busy="true"],
.era-cursor-win7[data-cursor-busy="true"] * {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='0 0 26 26'%3E%3Ccircle cx='13' cy='13' r='9' fill='rgba(20,184,166,0.18)' stroke='%230d9488' stroke-width='2.5'/%3E%3Cpath d='M13 4 A9 9 0 0 1 22 13' fill='none' stroke='%235eead4' stroke-width='2.5' stroke-linecap='round'/%3E%3C/svg%3E") 13 13, wait !important;
}

/* 8, 10 & 11: Crisp modern Fluent arrow + sleek Fluent blue circular spinner */
.era-cursor-win8,
.era-cursor-win10,
.era-cursor-win11 {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='26' viewBox='0 0 22 26'%3E%3Cpath d='M2 1.5 L2 18.5 L6.2 14.2 L9.5 21.8 L12.2 20.6 L8.9 13 L14.8 13 Z' fill='%23ffffff' stroke='%230f172a' stroke-width='1.35' stroke-linejoin='round'/%3E%3C/svg%3E") 2 1, auto;
}
.era-cursor-win8[data-cursor-busy="true"],
.era-cursor-win8[data-cursor-busy="true"] *,
.era-cursor-win10[data-cursor-busy="true"],
.era-cursor-win10[data-cursor-busy="true"] *,
.era-cursor-win11[data-cursor-busy="true"],
.era-cursor-win11[data-cursor-busy="true"] * {
  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='8.5' fill='none' stroke='rgba(56,189,248,0.28)' stroke-width='2.4'/%3E%3Cpath d='M12 3.5 A8.5 8.5 0 0 1 20.5 12' fill='none' stroke='%2338bdf8' stroke-width='2.4' stroke-linecap='round'/%3E%3C/svg%3E") 12 12, wait !important;
}
`;

export function injectEraCursorStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS_RULES;
  document.head.appendChild(style);
}
