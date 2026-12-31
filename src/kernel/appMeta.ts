import { EraIconKind } from '../eras/iconTypes';
import { ERA_CONFIG } from './eraConfig';
import { AppId, EraId } from './types';

export type AppIconKind = EraIconKind;

export interface AppMeta {
  id: AppId;
  title: (era: EraId) => string;
  commands: string[];
  icon: AppIconKind;
  defaultSize: { w: number; h: number };
  minSize: { w: number; h: number };
  singleton?: boolean;
  resizable?: boolean;
}

export const APP_META: Record<AppId, AppMeta> = {
  explorer: {
    id: 'explorer',
    title: (era) => {
      if (era === '1.0') return 'MS-DOS Executive';
      if (era === '3.1') return 'File Manager';
      if (era === '95' || era === 'xp') return 'Windows Explorer';
      return 'File Explorer';
    },
    commands: ['explorer', 'explorer.exe'],
    icon: 'computer',
    defaultSize: { w: 650, h: 430 },
    minSize: { w: 340, h: 240 },
    resizable: true,
  },
  notepad: {
    id: 'notepad',
    title: () => 'Untitled - Notepad',
    commands: ['notepad', 'notepad.exe'],
    icon: 'notepad',
    defaultSize: { w: 520, h: 380 },
    minSize: { w: 280, h: 200 },
    resizable: true,
  },
  paint: {
    id: 'paint',
    title: (era) => (era === '1.0' || era === '3.1' ? 'Paintbrush - (Untitled)' : 'untitled - Paint'),
    commands: ['mspaint', 'mspaint.exe', 'pbrush', 'paint'],
    icon: 'paint',
    defaultSize: { w: 660, h: 480 },
    minSize: { w: 460, h: 360 },
    resizable: true,
  },
  calculator: {
    id: 'calculator',
    title: () => 'Calculator',
    commands: ['calc', 'calc.exe'],
    icon: 'calculator',
    defaultSize: { w: 320, h: 400 },
    minSize: { w: 280, h: 350 },
    singleton: true,
    resizable: true,
  },
  terminal: {
    id: 'terminal',
    title: (era) => {
      if (era === '1.0' || era === '3.1' || era === '95') return 'MS-DOS Prompt';
      if (era === '11') return 'Windows Terminal';
      return 'Command Prompt';
    },
    commands: ['cmd', 'cmd.exe', 'command', 'command.com', 'wt', 'powershell'],
    icon: 'terminal',
    defaultSize: { w: 600, h: 390 },
    minSize: { w: 360, h: 230 },
    resizable: true,
  },
  browser: {
    id: 'browser',
    title: (era) => {
      if (era === '1.0') return 'MS-DOS Terminal · 2400 Baud BBS';
      if (era === '3.1') return 'Netscape Navigator 1.0';
      if (era === '95') {
        try {
          return sessionStorage.getItem('wes.win9xEdition') === '95'
            ? 'Microsoft Internet Explorer 4.0'
            : 'Microsoft Internet Explorer 5.0';
        } catch {
          return 'Microsoft Internet Explorer 5.0';
        }
      }
      if (era === 'xp') return 'Microsoft Internet Explorer 6';
      if (era === 'vista') return 'Windows Internet Explorer 7';
      if (era === '7') return 'Windows Internet Explorer 8';
      if (era === '8') return 'Internet Explorer';
      if (era === '10') return 'Google Chrome';
      return 'Microsoft Edge';
    },
    commands: ['iexplore', 'iexplore.exe', 'msedge', 'browser'],
    icon: 'browser',
    defaultSize: { w: 720, h: 490 },
    minSize: { w: 440, h: 320 },
    resizable: true,
  },
  minesweeper: {
    id: 'minesweeper',
    title: () => 'Minesweeper',
    commands: ['winmine', 'winmine.exe', 'minesweeper'],
    icon: 'minesweeper',
    defaultSize: { w: 320, h: 390 },
    minSize: { w: 270, h: 340 },
    singleton: true,
    resizable: true,
  },
  mediaplayer: {
    id: 'mediaplayer',
    title: (era) => {
      if (era === '1.0' || era === '3.1') return 'Media Player';
      if (era === '95') return 'Windows Media Player 6.4';
      if (era === 'xp') return 'Windows Media Player 10';
      if (era === 'vista') return 'Windows Media Player 11';
      if (era === '7') return 'Windows Media Player 12';
      if (era === '8') return 'Xbox Music';
      if (era === '10') return 'Groove Music';
      return 'Media Player';
    },
    commands: ['wmp', 'wmplayer', 'wmplayer.exe', 'mplayer', 'groove'],
    icon: 'mediaplayer',
    defaultSize: { w: 760, h: 520 },
    minSize: { w: 420, h: 320 },
    singleton: true,
    resizable: true,
  },
  regedit: {
    id: 'regedit',
    title: () => 'Registry Editor',
    commands: ['regedit', 'regedit.exe'],
    icon: 'regedit',
    defaultSize: { w: 660, h: 440 },
    minSize: { w: 440, h: 300 },
    singleton: true,
    resizable: true,
  },
  taskmgr: {
    id: 'taskmgr',
    title: () => 'Windows Task Manager',
    commands: ['taskmgr', 'taskmgr.exe'],
    icon: 'taskmgr',
    defaultSize: { w: 520, h: 420 },
    minSize: { w: 380, h: 310 },
    singleton: true,
    resizable: true,
  },
  settings: {
    id: 'settings',
    title: (era) =>
      ERA_CONFIG[era].desktopMenuLabel === 'Personalize' ? 'Personalization' : 'Display Properties',
    commands: ['desk.cpl', 'ms-settings:'],
    icon: 'settings',
    defaultSize: { w: 480, h: 430 },
    minSize: { w: 360, h: 320 },
    singleton: true,
    resizable: true,
  },
  controlpanel: {
    id: 'controlpanel',
    title: (era) => (era === '10' || era === '11' ? 'Settings & Control Panel' : 'Control Panel'),
    commands: ['control', 'control.exe', 'devmgmt.msc', 'sysdm.cpl', 'wei'],
    icon: 'settings',
    defaultSize: { w: 720, h: 490 },
    minSize: { w: 440, h: 340 },
    singleton: true,
    resizable: true,
  },
  upgrade: {
    id: 'upgrade',
    title: () => 'Windows Setup Wizard',
    commands: ['setup', 'setup.exe', 'upgrade'],
    icon: 'upgrade',
    defaultSize: { w: 520, h: 390 },
    minSize: { w: 460, h: 360 },
    singleton: true,
    resizable: false,
  },
  winver: {
    id: 'winver',
    title: (era) => `About ${ERA_CONFIG[era].label}`,
    commands: ['winver'],
    icon: 'winver',
    defaultSize: { w: 400, h: 260 },
    minSize: { w: 340, h: 220 },
    singleton: true,
    resizable: false,
  },
  properties: {
    id: 'properties',
    title: () => 'Properties',
    commands: [],
    icon: 'properties',
    defaultSize: { w: 360, h: 340 },
    minSize: { w: 320, h: 280 },
    resizable: false,
  },
  run: {
    id: 'run',
    title: () => 'Run',
    commands: [],
    icon: 'run',
    defaultSize: { w: 380, h: 175 },
    minSize: { w: 340, h: 165 },
    singleton: true,
    resizable: false,
  },
  msgbox: {
    id: 'msgbox',
    title: () => 'Windows',
    commands: [],
    icon: 'msgbox',
    defaultSize: { w: 380, h: 165 },
    minSize: { w: 280, h: 140 },
    resizable: false,
  },
  filedialog: {
    id: 'filedialog',
    title: () => 'Open',
    commands: [],
    icon: 'filedialog',
    defaultSize: { w: 500, h: 360 },
    minSize: { w: 400, h: 300 },
    resizable: true,
  },
  yahoo: {
    id: 'yahoo',
    title: () => 'Yahoo! Messenger',
    commands: ['yahoo', 'ymessenger', 'messenger'],
    icon: 'yahoo',
    defaultSize: { w: 580, h: 430 },
    minSize: { w: 420, h: 340 },
    singleton: true,
    resizable: true,
  },
  defrag: {
    id: 'defrag',
    title: (era) => (era === '8' || era === '10' || era === '11' ? 'Optimize Drives' : 'Disk Defragmenter'),
    commands: ['defrag', 'dfrgui'],
    icon: 'defrag',
    defaultSize: { w: 560, h: 420 },
    minSize: { w: 420, h: 320 },
    singleton: true,
    resizable: true,
  },
  winamp: {
    id: 'winamp',
    title: (era) =>
      era === '1.0' || era === '3.1'
        ? 'DOSAMP 0.8'
        : era === 'xp'
          ? 'Winamp 3.0'
          : era === 'vista' || era === '7'
            ? 'Winamp 5.05 Bento'
            : era === '8' || era === '10' || era === '11'
              ? 'Winamp 5.8 WACUP'
              : 'Winamp 2.91',
    commands: ['winamp', 'dosamp', 'soundmuseum'],
    icon: 'winamp',
    defaultSize: { w: 456, h: 540 },
    minSize: { w: 340, h: 96 },
    singleton: true,
    resizable: true,
  },
  cdburner: {
    id: 'cdburner',
    title: () => 'CD Burning ROM',
    commands: ['cdburner', 'nero', 'burn'],
    icon: 'cdburner',
    defaultSize: { w: 470, h: 410 },
    minSize: { w: 380, h: 340 },
    singleton: true,
    resizable: true,
  },
};
