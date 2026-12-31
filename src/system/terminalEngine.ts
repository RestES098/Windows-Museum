/**
 * Phase 5B-2: Shared 9-Era Terminal Engine, PowerShell Cmdlet Mapper,
 * `.BAT` Batch Script Interpreter & Tab Autocomplete Engine.
 * Wired 100% live to `vfsStore.ts`, `systemSettingsStore.ts`, `eraHardwareRegistry.ts`,
 * `useWindowManager`, and `useUserProfile`. Zero Unicode emojis — crisp text/ASCII only.
 */
import { loadUserProfile } from '../data/eraAvatars';
import { resolveEraHardwareProfile } from '../data/eraHardwareRegistry';
import { ERA_CONFIG } from '../kernel/eraConfig';
import type { AppId, EraId, VFSNode } from '../kernel/types';
import { VFS_IDS, getNodeSizeBytes, toDos83, useVFS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { gregorianToJalali } from './TaskbarInteractiveFlyouts';
import { completeQuest } from './questsStore';
import { getSystemSettings } from './systemSettingsStore';
import {
  VFS_ROOT_E_ID,
  copyNodes,
  createFile,
  createFolder,
  deleteToRecycleBin,
  formatBytes,
  getTotalUsedBytes,
  getVfsPath,
  isTextNode,
  listDir,
  moveNodes,
  permanentlyDelete,
  readFile,
  renameNode,
  resolveRelativePath,
  setHidden,
  writeFile,
} from './vfsStore';

export type TerminalProfileId = 'dos' | 'cmd' | 'powershell' | 'museum';

export type TerminalLineTone = 'normal' | 'info' | 'success' | 'warn' | 'error' | 'accent';

export interface TerminalOutputLine {
  id: string;
  text: string;
  tone?: TerminalLineTone;
}

export interface TerminalSessionState {
  cwdId: string;
  env: Record<string, string>;
  promptTemplate?: string;
  title?: string;
  bgHex?: string;
  fgHex?: string;
}

export interface TerminalColorScheme {
  id: string;
  name: string;
  bg: string;
  fg: string;
  accent: string;
  prompt: string;
}

export const DOS_HEX_COLORS: Record<string, string> = {
  '0': '#0C0C0C',
  '1': '#0037DA',
  '2': '#13A10E',
  '3': '#3A96DD',
  '4': '#C50F1F',
  '5': '#881798',
  '6': '#C19C00',
  '7': '#CCCCCC',
  '8': '#767676',
  '9': '#3B78FF',
  a: '#16C60C',
  b: '#61D6D6',
  c: '#E74856',
  d: '#B4009E',
  e: '#F9F1A5',
  f: '#F2F2F2',
};

export const TERMINAL_COLOR_SCHEMES: TerminalColorScheme[] = [
  { id: 'campbell', name: 'Campbell', bg: '#0C0C0C', fg: '#CCCCCC', accent: '#3B78FF', prompt: '#16C60C' },
  { id: 'one-half', name: 'One Half Dark', bg: '#282C34', fg: '#DCDFE4', accent: '#61AFEF', prompt: '#98C379' },
  { id: 'vintage-dos', name: 'Vintage DOS', bg: '#000000', fg: '#AAAAAA', accent: '#FFFFFF', prompt: '#AAAAAA' },
  { id: 'matrix-crt', name: 'Matrix CRT', bg: '#020B03', fg: '#22C55E', accent: '#86EFAC', prompt: '#4ADE80' },
  { id: 'solarized-light', name: 'Solarized Light', bg: '#FDF6E3', fg: '#586E75', accent: '#268BD2', prompt: '#859900' },
];

export interface TerminalHostCallbacks {
  era: EraId;
  profile: TerminalProfileId;
  history: string[];
  onPrint: (lines: Array<string | Omit<TerminalOutputLine, 'id'>>) => void;
  onClear: () => void;
  onColor: (bg: string, fg: string) => void;
  onTitle: (title: string) => void;
  onExit: () => void;
  onMatrixStart: () => void;
  onPauseRequest?: () => Promise<void>;
  onLaunchApp?: (appId: AppId, props?: Record<string, unknown>) => void;
  onReloadExplorer?: () => void;
  onTriggerBsod?: () => void;
  signal: AbortSignal;
}

export const KNOWN_COMMANDS = [
  'help', 'dir', 'ls', 'Get-ChildItem', 'cd', 'chdir', 'Set-Location', 'pwd', 'Get-Location',
  'md', 'mkdir', 'New-Item', 'rd', 'rmdir', 'type', 'cat', 'Get-Content', 'echo',
  'copy', 'cp', 'move', 'mv', 'ren', 'rename', 'del', 'rm', 'erase', 'touch',
  'attrib', 'tree', 'find', 'findstr', 'Select-String',
  'ver', 'cls', 'clear', 'title', 'prompt', 'exit', 'color',
  'date', 'time', 'Get-Date', 'whoami', 'hostname', 'set', 'history',
  'systeminfo', 'Get-ComputerInfo', 'tasklist', 'Get-Process', 'taskkill', 'Stop-Process',
  'start', 'notepad', 'explorer', 'ipconfig', 'Get-NetIPAddress',
  'ping', 'tracert', 'nslookup', 'netstat', 'chkdsk', 'sfc', 'timeout', 'pause', 'matrix',
  'Welcome_Script.bat',
];

export function createInitialSession(cwdId: string = VFS_IDS.rootC): TerminalSessionState {
  const profile = loadUserProfile();
  return {
    cwdId,
    env: {
      USERNAME: profile.displayName || 'Time Traveler',
      COMPUTERNAME: profile.computerName || 'MUSEUM-PC',
      PATH: 'C:\\Windows;C:\\System32',
    },
  };
}

export function getEraBanner(
  era: EraId,
  profile: TerminalProfileId,
  win9xEdition: '95' | '98' = '98',
  win8Edition: '8' | '8.1' = '8.1',
): string[] {
  if (profile === 'powershell') {
    const psVer =
      era === '11' ? '7.4.6' : era === '10' ? '5.1.19041' : era === '8' ? '4.0' : '2.0';
    return [
      `Windows PowerShell ${psVer}`,
      'Copyright (C) Microsoft Corporation. All rights reserved.',
      'Type "help" or "Get-ChildItem" to explore the shared VFS.',
      '',
    ];
  }
  if (profile === 'museum') {
    return [
      'Windows Museum · Collector\'s Edition — Diagnostics & Time-Travel Shell',
      'Shared VFS Active (C:\\, D:\\, E:\\) · Type "help" for commands.',
      '',
    ];
  }
  if (profile === 'dos' || era === '1.0' || era === '3.1') {
    return [
      era === '1.0'
        ? 'MS-DOS Version 3.10 (C) Copyright Microsoft Corp 1981-1985'
        : era === '3.1'
          ? 'MS-DOS Version 5.00 (C) Copyright Microsoft Corp 1981-1992'
          : win9xEdition === '98'
            ? 'Microsoft(R) Windows 98 SE [MS-DOS Prompt 4.10.2222]'
            : 'Microsoft(R) Windows 95 [MS-DOS Prompt 4.00.950]',
      '(C)Copyright Microsoft Corp 1981-1999. Type "help" for commands.',
      '',
    ];
  }
  const ver =
    era === '95'
      ? win9xEdition === '98'
        ? 'Microsoft Windows 98 SE [Version 4.10.2222]'
        : 'Microsoft Windows 95 [Version 4.00.950]'
      : era === '8'
        ? win8Edition === '8.1'
          ? 'Microsoft Windows [Version 6.3.9600]'
          : 'Microsoft Windows [Version 6.2.9200]'
        : `${ERA_CONFIG[era].label} [${ERA_CONFIG[era].versionText}]`;
  return [
    ver,
    '(c) Microsoft Corporation. All rights reserved. Type "help" for commands.',
    '',
  ];
}

export function getEraPrompt(
  cwdId: string,
  era: EraId,
  profile: TerminalProfileId,
  promptTemplate?: string,
): string {
  const path = getVfsPath(cwdId, era);
  if (promptTemplate) {
    return promptTemplate.replace(/\$P/gi, path).replace(/\$G/gi, '>');
  }
  if (profile === 'powershell') return `PS ${path}> `;
  if (profile === 'museum') return `[MUSEUM ${path}]> `;
  return `${path}>`;
}

function getFormattedDateTime(): { date: string; time: string } {
  const sys = getSystemSettings();
  const now = new Date();
  const time = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: !sys.clock24h,
  });
  let date = now.toLocaleDateString();
  if (sys.calendarType === 'jalali') {
    const j = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
    date = `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')} (Jalali)`;
  }
  return { date, time };
}

function expandEnv(text: string, state: TerminalSessionState, era: EraId): string {
  const profile = loadUserProfile();
  const { date, time } = getFormattedDateTime();
  const vars: Record<string, string> = {
    ...state.env,
    USERNAME: state.env.USERNAME || profile.displayName || 'Time Traveler',
    COMPUTERNAME: state.env.COMPUTERNAME || profile.computerName || 'MUSEUM-PC',
    OS: ERA_CONFIG[era].label,
    ERA: era,
    CD: getVfsPath(state.cwdId, era),
    DATE: date,
    TIME: time,
  };
  return text.replace(/%([^%]+)%/g, (whole, key: string) => {
    const hit = Object.entries(vars).find(([k]) => k.toLowerCase() === key.toLowerCase());
    return hit ? hit[1] : whole;
  });
}

function sleepAbortable(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function splitTokens(line: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) !== null) {
    out.push(m[1] ?? m[2]);
  }
  return out;
}

function parseRedirection(raw: string): { cmdPart: string; redirect?: { op: '>' | '>>'; target: string } } {
  const match = /^(.*?)(>>|>)\s*("[^"]+"|\S+)\s*$/.exec(raw);
  if (!match) return { cmdPart: raw };
  return {
    cmdPart: match[1].trim(),
    redirect: {
      op: match[2] as '>' | '>>',
      target: match[3].replace(/^"(.*)"$/, '$1').trim(),
    },
  };
}

function writeRedirectOutput(
  cwdId: string,
  targetPath: string,
  content: string,
  append: boolean,
  era: EraId,
): string | null {
  const resolved = resolveRelativePath(cwdId, targetPath, era);
  if (resolved) {
    const existing = useVFS.getState().nodes[resolved];
    if (existing && existing.kind === 'file') {
      const nextText = append ? `${existing.content ?? ''}\r\n${content}` : content;
      writeFile(resolved, nextText);
      return getVfsPath(resolved, era);
    }
  }
  const clean = targetPath.replace(/\//g, '\\');
  const slashIdx = clean.lastIndexOf('\\');
  const parentPath = slashIdx >= 0 ? clean.slice(0, slashIdx) || 'C:\\' : '';
  const fileName = slashIdx >= 0 ? clean.slice(slashIdx + 1) : clean;
  const parentId = parentPath ? resolveRelativePath(cwdId, parentPath, era) : cwdId;
  if (!parentId || !fileName) return null;
  const created = createFile(parentId, fileName, content, 'text');
  return created ? getVfsPath(created.id, era) : null;
}

function buildTreeLines(dirId: string, era: EraId, prefix = '', depth = 0): string[] {
  if (depth > 4) return [];
  const items = listDir(dirId, era, getSystemSettings().showHiddenFiles);
  const out: string[] = [];
  items.forEach((item, idx) => {
    const last = idx === items.length - 1;
    const branch = last ? '└── ' : '├── ';
    out.push(`${prefix}${branch}${item.name}`);
    if (item.kind === 'folder') {
      const nextPrefix = prefix + (last ? '    ' : '│   ');
      out.push(...buildTreeLines(item.id, era, nextPrefix, depth + 1));
    }
  });
  return out;
}

export async function runBatchScript(
  nodeIdOrPath: string,
  state: TerminalSessionState,
  host: TerminalHostCallbacks,
): Promise<void> {
  const targetId = resolveRelativePath(state.cwdId, nodeIdOrPath, host.era);
  if (!targetId) {
    host.onPrint([{ text: `Batch file not found: ${nodeIdOrPath}`, tone: 'error' }]);
    return;
  }
  const raw = readFile(targetId);
  if (raw === null) {
    host.onPrint([{ text: `Cannot read script: ${nodeIdOrPath}`, tone: 'error' }]);
    return;
  }

  let echoOn = true;
  const lines = raw.split(/\r?\n/);
  for (const rawLine of lines) {
    if (host.signal.aborted) {
      host.onPrint([{ text: '^C (Batch job terminated)', tone: 'warn' }]);
      return;
    }
    const line = rawLine.trim();
    if (!line) continue;
    const low = line.toLowerCase();
    if (low === '@echo off') {
      echoOn = false;
      continue;
    }
    if (low === '@echo on') {
      echoOn = true;
      continue;
    }
    if (low.startsWith('rem ') || low === 'rem' || low.startsWith('::')) continue;

    const silent = line.startsWith('@');
    const execLine = silent ? line.slice(1).trim() : line;
    if (echoOn && !silent) {
      host.onPrint([{ text: `${getEraPrompt(state.cwdId, host.era, host.profile)}${execLine}`, tone: 'info' }]);
    }

    if (execLine.toLowerCase().startsWith('if exist ')) {
      const rest = execLine.slice(9).trim();
      const firstSpace = rest.indexOf(' ');
      if (firstSpace > 0) {
        const checkPath = rest.slice(0, firstSpace);
        const subCmd = rest.slice(firstSpace + 1).trim();
        if (resolveRelativePath(state.cwdId, checkPath, host.era)) {
          await executeTerminalLine(subCmd, state, host);
        }
      }
      continue;
    }

    await executeTerminalLine(execLine, state, host);
  }
}

export async function executeTerminalLine(
  rawInput: string,
  state: TerminalSessionState,
  host: TerminalHostCallbacks,
): Promise<void> {
  const expanded = expandEnv(rawInput.trim(), state, host.era);
  if (!expanded) return;

  const { cmdPart, redirect } = parseRedirection(expanded);
  const tokens = splitTokens(cmdPart);
  if (tokens.length === 0) return;

  const cmd = tokens[0].toLowerCase();
  const args = tokens.slice(1);
  const argText = cmdPart.slice(tokens[0].length).trim();

  const emit = (items: Array<string | Omit<TerminalOutputLine, 'id'>>) => {
    if (redirect) {
      const body = items.map((x) => (typeof x === 'string' ? x : x.text)).join('\r\n');
      const saved = writeRedirectOutput(state.cwdId, redirect.target, body, redirect.op === '>>', host.era);
      if (!saved) {
        host.onPrint([{ text: `The system cannot find the path specified: ${redirect.target}`, tone: 'error' }]);
      }
      return;
    }
    host.onPrint(items);
  };

  // Drive switch (e.g. C:, D:, E:)
  if (/^[a-zA-Z]:$/.test(cmd)) {
    const target = resolveRelativePath(state.cwdId, cmd, host.era);
    if (!target) {
      emit([{ text: `The system cannot find the drive specified: ${cmd.toUpperCase()}`, tone: 'error' }]);
      return;
    }
    state.cwdId = target;
    return;
  }

  // Direct .bat / .cmd script execution
  if (cmd.endsWith('.bat') || cmd.endsWith('.cmd')) {
    completeQuest('q-run-bat');
    await runBatchScript(tokens[0], state, host);
    return;
  }

  switch (cmd) {
    case 'help': {
      emit([
        { text: 'Windows Museum · Collector\'s Edition — Available Commands & Cmdlets:', tone: 'accent' },
        '  FILES   : dir/ls/Get-ChildItem [/a /w /s], cd, pwd, md/mkdir, rd/rmdir,',
        '            type/cat/Get-Content, echo (> / >>), copy, move, ren, del [/f],',
        '            touch, attrib [+h|-h], tree, find/findstr/Select-String',
        '  SYSTEM  : ver, cls/clear, color [bg][fg], title, prompt, date, time,',
        '            whoami, hostname, set [K=V], history, systeminfo, tasklist,',
        '            taskkill /im <exe>, start <app|url>, notepad <file>, explorer <dir>',
        '  NETWORK : ipconfig [/all /flushdns], ping <host>, tracert <host>,',
        '            nslookup <host>, netstat',
        '  TOOLS   : chkdsk, sfc /scannow, timeout /t N, pause, matrix, exit',
        '  SCRIPTS : Run any .bat / .cmd file (e.g. Welcome_Script.bat)',
      ]);
      return;
    }

    case 'cls':
    case 'clear':
      host.onClear();
      return;

    case 'exit':
      host.onExit();
      return;

    case 'title':
      state.title = argText || 'Terminal';
      host.onTitle(state.title);
      return;

    case 'prompt':
      state.promptTemplate = argText || undefined;
      return;

    case 'color': {
      const code = (args[0] ?? '').toLowerCase();
      if (!code) {
        host.onColor('#0C0C0C', '#CCCCCC');
        return;
      }
      if (/^[0-9a-f]{2}$/.test(code) && code[0] !== code[1]) {
        host.onColor(DOS_HEX_COLORS[code[0]], DOS_HEX_COLORS[code[1]]);
      } else if (/^[0-9a-f]$/.test(code)) {
        host.onColor(state.bgHex ?? '#0C0C0C', DOS_HEX_COLORS[code[0]]);
      } else {
        emit([{ text: 'Usage: color [bg][fg] using hex 0-F (e.g. color 0a, color 1f, color 0e)', tone: 'warn' }]);
      }
      return;
    }

    case 'ver': {
      emit([
        `${ERA_CONFIG[host.era].label} [${ERA_CONFIG[host.era].versionText}]`,
        'Windows Museum · Collector\'s Edition Shared VFS Kernel',
      ]);
      return;
    }

    case 'whoami': {
      const p = loadUserProfile();
      emit([`${p.computerName || 'MUSEUM-PC'}\\${p.displayName || 'Time Traveler'}`]);
      return;
    }

    case 'hostname': {
      emit([loadUserProfile().computerName || 'MUSEUM-PC']);
      return;
    }

    case 'date':
    case 'time':
    case 'get-date': {
      const dt = getFormattedDateTime();
      emit([cmd === 'time' ? `Current time: ${dt.time}` : cmd === 'date' ? `Current date: ${dt.date}` : `${dt.date}  ${dt.time}`]);
      return;
    }

    case 'set': {
      if (!argText) {
        emit(Object.entries(state.env).map(([k, v]) => `${k}=${v}`));
        return;
      }
      const eq = argText.indexOf('=');
      if (eq > 0) {
        state.env[argText.slice(0, eq).trim()] = argText.slice(eq + 1);
      } else {
        emit([{ text: `Environment variable ${argText} not defined.`, tone: 'warn' }]);
      }
      return;
    }

    case 'history':
      emit(host.history.length ? host.history.map((h, i) => `  ${String(i + 1).padStart(3, ' ')}  ${h}`) : ['(empty)']);
      return;

    case 'echo': {
      const text = expanded.slice(tokens[0].length).replace(/(>>|>)\s*("[^"]+"|\S+)\s*$/, '').trim();
      emit([text]);
      return;
    }

    case 'pwd':
    case 'get-location':
      emit([getVfsPath(state.cwdId, host.era)]);
      return;

    case 'cd':
    case 'chdir':
    case 'set-location': {
      if (args.length === 0) {
        emit([getVfsPath(state.cwdId, host.era)]);
        return;
      }
      const cleanArg = args.filter((a) => a.toLowerCase() !== '/d').join(' ');
      const targetId = resolveRelativePath(state.cwdId, cleanArg, host.era);
      const node = targetId ? useVFS.getState().nodes[targetId] : undefined;
      if (!targetId || !node || node.kind === 'file') {
        emit([{ text: `The system cannot find the path specified: ${cleanArg}`, tone: 'error' }]);
        return;
      }
      state.cwdId = targetId;
      return;
    }

    case 'dir':
    case 'ls':
    case 'get-childitem': {
      const flags = new Set(args.filter((a) => a.startsWith('/') || a.startsWith('-')).map((a) => a.toLowerCase()));
      const pathArg = args.find((a) => !a.startsWith('/') && !a.startsWith('-'));
      const targetId = pathArg ? resolveRelativePath(state.cwdId, pathArg, host.era) : state.cwdId;
      if (!targetId) {
        emit([{ text: `File Not Found: ${pathArg}`, tone: 'error' }]);
        return;
      }
      const showHidden = flags.has('/a') || flags.has('-force') || getSystemSettings().showHiddenFiles;
      const items = listDir(targetId, host.era, showHidden);
      const pathStr = getVfsPath(targetId, host.era);

      if (flags.has('/w')) {
        const names = items.map((i) => (i.kind === 'folder' ? `[${i.name}]` : i.name));
        emit([` Directory of ${pathStr}`, names.join('   ') || '(empty)']);
        return;
      }

      const nodes = useVFS.getState().nodes;
      const isDos = host.profile === 'dos' || host.era === '1.0' || host.era === '3.1' || host.era === '95';
      const out: string[] = [
        ` Volume in drive ${pathStr[0]} is WINDOWS_MUSEUM`,
        ` Directory of ${pathStr}`,
        '',
      ];
      let totalBytes = 0;
      for (const n of items) {
        const bytes = getNodeSizeBytes(nodes, n.id);
        totalBytes += bytes;
        const dt = new Date(n.modifiedAt || Date.now()).toLocaleDateString();
        const hid = n.props?.hiddenSystem ? ' [H]' : '';
        if (host.profile === 'powershell') {
          const mode = n.kind === 'folder' ? 'd-----' : n.props?.hiddenSystem ? '-a-h--' : '-a----';
          out.push(`${mode}  ${dt.padEnd(10)} ${String(n.kind === 'folder' ? '' : bytes).padStart(8)}  ${n.name}`);
        } else if (isDos) {
          const dosName = n.kind === 'folder' ? toDos83(n.name) : toDos83(n.name);
          const col = n.kind === 'folder' ? '<DIR>   ' : String(bytes).padStart(8);
          out.push(`${dosName.padEnd(14)} ${col}  ${dt}${hid}`);
        } else {
          const col = n.kind === 'folder' ? '<DIR>         ' : String(bytes).padStart(14);
          out.push(`${dt.padEnd(11)} ${col}  ${n.name}${hid}`);
        }
      }
      out.push('', `  ${items.length} item(s)    ${formatBytes(totalBytes)}`);
      emit(out);
      return;
    }

    case 'md':
    case 'mkdir':
    case 'new-item': {
      const name = args.filter((a) => !a.startsWith('-')).join(' ');
      if (!name) {
        emit([{ text: 'The syntax of the command is incorrect. Usage: mkdir <name>', tone: 'error' }]);
        return;
      }
      const created = createFolder(state.cwdId, name);
      if (created) emit([{ text: `Created directory: ${getVfsPath(created.id, host.era)}`, tone: 'success' }]);
      else emit([{ text: `Could not create directory: ${name}`, tone: 'error' }]);
      return;
    }

    case 'touch': {
      if (!args[0]) {
        emit([{ text: 'Usage: touch <filename>', tone: 'warn' }]);
        return;
      }
      const created = createFile(state.cwdId, args[0], '', 'text');
      if (created) emit([{ text: `Created file: ${getVfsPath(created.id, host.era)}`, tone: 'success' }]);
      return;
    }

    case 'rd':
    case 'rmdir':
    case 'del':
    case 'rm':
    case 'erase': {
      const force = args.some((a) => a.toLowerCase() === '/f' || a.toLowerCase() === '-force');
      const targetArg = args.find((a) => !a.startsWith('/') && !a.startsWith('-'));
      if (!targetArg) {
        emit([{ text: `Usage: ${cmd} [/f] <path>`, tone: 'warn' }]);
        return;
      }
      const targetId = resolveRelativePath(state.cwdId, targetArg, host.era);
      if (!targetId) {
        emit([{ text: `Could Not Find ${targetArg}`, tone: 'error' }]);
        return;
      }
      const node = useVFS.getState().nodes[targetId];
      if (!node || node.systemFolder || node.kind === 'drive') {
        emit([{ text: 'Access is denied (protected system item).', tone: 'error' }]);
        return;
      }
      if (force) {
        permanentlyDelete(targetId);
        emit([{ text: `Permanently deleted: ${node.name}`, tone: 'warn' }]);
      } else {
        deleteToRecycleBin(targetId);
        emit([{ text: `Moved to Recycle Bin: ${node.name}`, tone: 'info' }]);
      }
      return;
    }

    case 'type':
    case 'cat':
    case 'get-content': {
      if (!args[0]) {
        emit([{ text: `Usage: ${cmd} <filename>`, tone: 'warn' }]);
        return;
      }
      const targetId = resolveRelativePath(state.cwdId, args.join(' '), host.era);
      const txt = targetId ? readFile(targetId) : null;
      if (txt === null) {
        emit([{ text: `The system cannot find the file specified: ${args.join(' ')}`, tone: 'error' }]);
        return;
      }
      emit(txt.split(/\r?\n/));
      return;
    }

    case 'copy':
    case 'cp': {
      if (args.length < 2) {
        emit([{ text: 'Usage: copy <source> <destFolder>', tone: 'warn' }]);
        return;
      }
      const srcId = resolveRelativePath(state.cwdId, args[0], host.era);
      const dstId = resolveRelativePath(state.cwdId, args[1], host.era);
      if (!srcId || !dstId) {
        emit([{ text: 'The system cannot find the path specified.', tone: 'error' }]);
        return;
      }
      const copies = copyNodes([srcId], dstId);
      emit([{ text: `        ${copies.length} file(s) copied.`, tone: 'success' }]);
      return;
    }

    case 'move':
    case 'mv': {
      if (args.length < 2) {
        emit([{ text: 'Usage: move <source> <destFolder>', tone: 'warn' }]);
        return;
      }
      const srcId = resolveRelativePath(state.cwdId, args[0], host.era);
      const dstId = resolveRelativePath(state.cwdId, args[1], host.era);
      if (!srcId || !dstId) {
        emit([{ text: 'The system cannot find the path specified.', tone: 'error' }]);
        return;
      }
      const count = moveNodes([srcId], dstId);
      emit([{ text: `        ${count} item(s) moved.`, tone: 'success' }]);
      return;
    }

    case 'ren':
    case 'rename': {
      if (args.length < 2) {
        emit([{ text: 'Usage: ren <oldname> <newname>', tone: 'warn' }]);
        return;
      }
      const srcId = resolveRelativePath(state.cwdId, args[0], host.era);
      if (!srcId) {
        emit([{ text: `File not found: ${args[0]}`, tone: 'error' }]);
        return;
      }
      const res = renameNode(srcId, args[1]);
      if (res.error) emit([{ text: res.error, tone: 'error' }]);
      else emit([{ text: `Renamed to ${args[1]}`, tone: 'success' }]);
      return;
    }

    case 'attrib': {
      if (args.length === 0) {
        const items = listDir(state.cwdId, host.era, true);
        emit(
          items.map((n) => {
            const h = n.props?.hiddenSystem ? 'H' : ' ';
            const s = n.systemFolder ? 'S' : ' ';
            return `A ${h} ${s}      ${getVfsPath(n.id, host.era)}`;
          }),
        );
        return;
      }
      const flag = args[0].toLowerCase();
      if ((flag === '+h' || flag === '-h') && args[1]) {
        const targetId = resolveRelativePath(state.cwdId, args.slice(1).join(' '), host.era);
        if (!targetId) {
          emit([{ text: `File not found - ${args.slice(1).join(' ')}`, tone: 'error' }]);
          return;
        }
        setHidden(targetId, flag === '+h');
        emit([{ text: `Updated hidden attribute (${flag.toUpperCase()}) on ${useVFS.getState().nodes[targetId]?.name}`, tone: 'success' }]);
        return;
      }
      emit([{ text: 'Usage: attrib [+h|-h] <path>', tone: 'warn' }]);
      return;
    }

    case 'tree': {
      const targetId = args[0] ? resolveRelativePath(state.cwdId, args[0], host.era) : state.cwdId;
      if (!targetId) {
        emit([{ text: 'Invalid path.', tone: 'error' }]);
        return;
      }
      emit([getVfsPath(targetId, host.era), ...buildTreeLines(targetId, host.era)]);
      return;
    }

    case 'find':
    case 'findstr':
    case 'select-string': {
      const q = args[0];
      if (!q) {
        emit([{ text: `Usage: ${cmd} <pattern>`, tone: 'warn' }]);
        return;
      }
      const lowQ = q.toLowerCase();
      const hits: string[] = [];
      for (const n of Object.values(useVFS.getState().nodes)) {
        if (n.kind !== 'file' || n.parentId === VFS_IDS.recycle || !isTextNode(n)) continue;
        const lines = (n.content ?? '').split(/\r?\n/);
        lines.forEach((ln, idx) => {
          if (ln.toLowerCase().includes(lowQ)) {
            hits.push(`${getVfsPath(n.id, host.era)}:${idx + 1}: ${ln.trim().slice(0, 80)}`);
          }
        });
      }
      emit(hits.length ? hits.slice(0, 30) : [`No matches found for "${q}".`]);
      return;
    }

    case 'systeminfo':
    case 'get-computerinfo': {
      const hw = resolveEraHardwareProfile(host.era, '98', '8.1');
      const sys = getSystemSettings();
      const p = loadUserProfile();
      const used = getTotalUsedBytes();
      emit([
        { text: `Host Name:           ${p.computerName || 'MUSEUM-PC'}`, tone: 'accent' },
        `OS Name:             ${ERA_CONFIG[host.era].label}`,
        `OS Version:          ${ERA_CONFIG[host.era].versionText}`,
        `Registered Owner:    ${p.displayName || 'Time Traveler'}`,
        `Processor:           ${hw.cpu}`,
        `Total Memory:        ${hw.ram}`,
        `Display Resolution:  ${sys.resolutionLabel} (${sys.uiScale}%)`,
        `Power Plan:          ${sys.powerPlan}`,
        `Shared VFS Used:     ${formatBytes(used)} (${Object.keys(useVFS.getState().nodes).length} nodes)`,
        `Museum Build:        Windows Museum · Collector's Edition`,
      ]);
      return;
    }

    case 'tasklist':
    case 'get-process': {
      const wins = useWindowManager.getState().windows;
      const rows = [
        { text: 'Image Name                 PID   Session      Mem Usage', tone: 'accent' as const },
        '========================= ===== ========== ============',
        'csrss.exe                   412  Console        4,120 K',
        'winlogon.exe                588  Console        8,960 K',
        'explorer.exe               1048  Console       42,880 K',
        'dwm.exe                    1192  Console       58,240 K',
      ];
      wins.forEach((w, idx) => {
        const name = `${w.appId}.exe`.padEnd(25);
        rows.push(`${name} ${String(2040 + idx * 36).padStart(5)}  Console       ${String(24 + idx * 14).padStart(3)},400 K`);
      });
      emit(rows);
      return;
    }

    case 'taskkill':
    case 'stop-process': {
      const rawName = args.find((a) => a.toLowerCase().endsWith('.exe')) ?? args[args.length - 1] ?? '';
      const target = rawName.toLowerCase();
      if (!target) {
        emit([{ text: 'Usage: taskkill /im <process.exe>', tone: 'warn' }]);
        return;
      }
      if (target === 'explorer.exe') {
        emit([{ text: 'SUCCESS: Terminating explorer.exe — reloading shell in 2s...', tone: 'warn' }]);
        host.onReloadExplorer?.();
        return;
      }
      if (target === 'csrss.exe') {
        emit([{ text: 'CRITICAL_PROCESS_DIED — initiating BSOD...', tone: 'error' }]);
        host.onTriggerBsod?.();
        return;
      }
      const wm = useWindowManager.getState();
      const base = target.replace(/\.exe$/, '');
      const match = wm.windows.find((w) => w.appId.toLowerCase() === base);
      if (match) {
        wm.forceClose(match.id);
        emit([{ text: `SUCCESS: Sent termination signal to "${match.appId}.exe".`, tone: 'success' }]);
      } else {
        emit([{ text: `ERROR: The process "${rawName}" not found.`, tone: 'error' }]);
      }
      return;
    }

    case 'notepad': {
      const fileArg = args.join(' ');
      if (!fileArg) {
        host.onLaunchApp?.('notepad');
        return;
      }
      let targetId = resolveRelativePath(state.cwdId, fileArg, host.era);
      if (!targetId) {
        const created = createFile(state.cwdId, fileArg, '', 'text');
        targetId = created?.id ?? null;
      }
      host.onLaunchApp?.('notepad', targetId ? { fileId: targetId } : undefined);
      return;
    }

    case 'explorer': {
      const dirId = args[0] ? resolveRelativePath(state.cwdId, args.join(' '), host.era) : state.cwdId;
      host.onLaunchApp?.('explorer', { folderId: dirId ?? VFS_IDS.computer });
      return;
    }

    case 'start': {
      const target = args.join(' ');
      if (!target) {
        host.onLaunchApp?.('terminal');
        return;
      }
      const low = target.toLowerCase();
      if (low.startsWith('http://') || low.startsWith('https://')) {
        host.onLaunchApp?.('browser', { url: target });
        return;
      }
      const appMap: Record<string, AppId> = {
        notepad: 'notepad',
        calc: 'calculator',
        calculator: 'calculator',
        mspaint: 'paint',
        paint: 'paint',
        control: 'controlpanel',
        settings: 'controlpanel',
        taskmgr: 'taskmgr',
        winver: 'winver',
        explorer: 'explorer',
        regedit: 'regedit',
        minesweeper: 'minesweeper',
        winamp: 'winamp',
        cmd: 'terminal',
        terminal: 'terminal',
        browser: 'browser',
      };
      if (appMap[low]) {
        host.onLaunchApp?.(appMap[low]);
        emit([{ text: `Started ${target}`, tone: 'success' }]);
        return;
      }
      const nodeId = resolveRelativePath(state.cwdId, target, host.era);
      if (nodeId) {
        const n = useVFS.getState().nodes[nodeId];
        if (n?.name.toLowerCase().endsWith('.bat') || n?.name.toLowerCase().endsWith('.cmd')) {
          await runBatchScript(nodeId, state, host);
          return;
        }
        if (n?.kind === 'file') {
          host.onLaunchApp?.('notepad', { fileId: n.id });
          return;
        }
        host.onLaunchApp?.('explorer', { folderId: n.id });
        return;
      }
      emit([{ text: `Cannot find "${target}".`, tone: 'error' }]);
      return;
    }

    case 'ipconfig':
    case 'get-netipaddress': {
      const sys = getSystemSettings();
      const offline = sys.airplaneMode || !sys.wifiEnabled;
      const flag = (args[0] ?? '').toLowerCase();
      if (flag === '/flushdns') {
        emit([{ text: 'Windows IP Configuration\r\nSuccessfully flushed the DNS Resolver Cache.', tone: 'success' }]);
        return;
      }
      emit([
        { text: 'Windows IP Configuration', tone: 'accent' },
        '',
        'Wireless LAN adapter Wi-Fi:',
        offline
          ? { text: '   Media State . . . . . . . . . . . : Media disconnected (Airplane / Wi-Fi Off)', tone: 'warn' }
          : '   IPv4 Address. . . . . . . . . . . : 192.168.1.104',
        offline ? '   Metered Connection. . . . . . . . : N/A' : `   Metered Connection. . . . . . . . : ${sys.meteredConnection ? 'Yes' : 'No'}`,
        `   DNS Servers . . . . . . . . . . . : ${sys.dnsProfile === 'auto' ? '192.168.1.1' : sys.dnsProfile}`,
        ...(flag === '/all'
          ? ['   DHCP Enabled. . . . . . . . . . . : Yes', '   Physical Address. . . . . . . . . : 00-1A-2B-3C-4D-5E']
          : []),
      ]);
      return;
    }

    case 'ping': {
      const target = args[0] || 'museum.local';
      const sys = getSystemSettings();
      if (sys.airplaneMode || !sys.wifiEnabled) {
        emit([
          `Pinging ${target} with 32 bytes of data:`,
          { text: 'PING: transmit failed. General failure. (Airplane Mode / Wi-Fi Off)', tone: 'error' },
        ]);
        return;
      }
      host.onPrint([`Pinging ${target} [192.0.2.42] with 32 bytes of data:`]);
      const times: number[] = [];
      for (let i = 0; i < 4; i++) {
        const ok = await sleepAbortable(420, host.signal);
        if (!ok) {
          host.onPrint([{ text: '^C', tone: 'warn' }]);
          return;
        }
        const ms = 11 + Math.floor(Math.random() * 19);
        times.push(ms);
        host.onPrint([`Reply from 192.0.2.42: bytes=32 time=${ms}ms TTL=56`]);
      }
      const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      host.onPrint([
        '',
        `Ping statistics for 192.0.2.42: Sent = 4, Received = 4, Lost = 0 (0% loss), Average = ${avg}ms`,
      ]);
      return;
    }

    case 'tracert': {
      const target = args[0] || 'windows-museum.local';
      const sys = getSystemSettings();
      if (sys.airplaneMode || !sys.wifiEnabled) {
        emit([{ text: 'Unable to resolve target system name (Offline).', tone: 'error' }]);
        return;
      }
      host.onPrint([`Tracing route to ${target} [192.0.2.42] over a maximum of 6 hops:`]);
      const hops = ['192.168.1.1', '10.14.0.1', '172.16.40.2', '203.0.113.8', '198.51.100.14', '192.0.2.42'];
      for (let i = 0; i < hops.length; i++) {
        const ok = await sleepAbortable(340, host.signal);
        if (!ok) {
          host.onPrint([{ text: '^C', tone: 'warn' }]);
          return;
        }
        host.onPrint([`  ${i + 1}     ${3 + i * 4} ms     ${4 + i * 4} ms     ${2 + i * 4} ms  ${hops[i]}`]);
      }
      host.onPrint([{ text: 'Trace complete.', tone: 'success' }]);
      return;
    }

    case 'nslookup': {
      const hostName = args[0] || 'windows-museum.local';
      const sys = getSystemSettings();
      emit([
        `Server:  ${sys.dnsProfile === 'auto' ? 'router.local' : sys.dnsProfile}`,
        `Address: ${sys.dnsProfile === 'auto' ? '192.168.1.1' : sys.dnsProfile}`,
        `Name:    ${hostName}`,
        'Address: 192.0.2.42',
      ]);
      return;
    }

    case 'netstat': {
      emit([
        'Active Connections',
        '  Proto  Local Address          Foreign Address        State',
        '  TCP    192.168.1.104:443      192.0.2.42:443         ESTABLISHED',
        '  TCP    127.0.0.1:5173         0.0.0.0:0              LISTENING',
      ]);
      return;
    }

    case 'chkdsk': {
      const nodes = Object.values(useVFS.getState().nodes);
      const files = nodes.filter((n) => n.kind === 'file').length;
      const dirs = nodes.filter((n) => n.kind === 'folder').length;
      host.onPrint(['Checking file system on C: (Shared Museum VFS)...']);
      for (const stage of [
        'Stage 1: Examining basic file system structure... Done.',
        'Stage 2: Examining file name linkage... Done.',
        'Stage 3: Examining security descriptors... Done.',
      ]) {
        const ok = await sleepAbortable(380, host.signal);
        if (!ok) {
          host.onPrint([{ text: '^C', tone: 'warn' }]);
          return;
        }
        host.onPrint([stage]);
      }
      host.onPrint([
        { text: `Windows has scanned the VFS: ${files} files, ${dirs} folders, ${formatBytes(getTotalUsedBytes())} used.`, tone: 'success' },
      ]);
      return;
    }

    case 'sfc': {
      host.onPrint(['Beginning system scan. This process will take a moment...']);
      for (const pct of [12, 34, 62, 85, 100]) {
        const ok = await sleepAbortable(360, host.signal);
        if (!ok) {
          host.onPrint([{ text: '^C', tone: 'warn' }]);
          return;
        }
        host.onPrint([`Verification ${pct}% complete.`]);
      }
      host.onPrint([{ text: 'Windows Resource Protection did not find any integrity violations.', tone: 'success' }]);
      return;
    }

    case 'timeout': {
      const idx = args.findIndex((a) => a.toLowerCase() === '/t');
      const sec = Math.max(0, Math.min(10, parseInt(args[idx >= 0 ? idx + 1 : 0] ?? '1', 10) || 1));
      host.onPrint([`Waiting for ${sec} second(s)...`]);
      const ok = await sleepAbortable(sec * 1000, host.signal);
      if (!ok) host.onPrint([{ text: '^C', tone: 'warn' }]);
      return;
    }

    case 'pause': {
      host.onPrint([{ text: 'Press any key to continue . . .', tone: 'info' }]);
      if (host.onPauseRequest) await host.onPauseRequest();
      return;
    }

    case 'matrix':
      host.onMatrixStart();
      return;

    default: {
      // Allow typing bare script name inside current dir
      const maybeScript = resolveRelativePath(state.cwdId, tokens[0], host.era);
      const n: VFSNode | undefined = maybeScript ? useVFS.getState().nodes[maybeScript] : undefined;
      if (n && n.kind === 'file' && (n.name.toLowerCase().endsWith('.bat') || n.name.toLowerCase().endsWith('.cmd'))) {
        await runBatchScript(n.id, state, host);
        return;
      }
      emit([
        {
          text: `'${tokens[0]}' is not recognized as an internal or external command, operable program or batch file.`,
          tone: 'error',
        },
      ]);
    }
  }
}

export function autocompleteTerminalInput(
  input: string,
  cwdId: string,
  era: EraId,
): string[] {
  const trimmed = input;
  const parts = trimmed.split(/\s+/);
  if (parts.length <= 1) {
    const prefix = (parts[0] ?? '').toLowerCase();
    const cmdHits = KNOWN_COMMANDS.filter((c) => c.toLowerCase().startsWith(prefix));
    const fileHits = listDir(cwdId, era, false)
      .map((n) => n.name)
      .filter((name) => name.toLowerCase().startsWith(prefix));
    return Array.from(new Set([...cmdHits, ...fileHits]));
  }
  const last = parts[parts.length - 1];
  const prefix = last.toLowerCase();
  const base = parts.slice(0, -1).join(' ');
  const fileHits = listDir(cwdId, era, true)
    .map((n) => n.name)
    .filter((name) => name.toLowerCase().startsWith(prefix))
    .map((name) => `${base} ${name.includes(' ') ? `"${name}"` : name}`);
  return fileHits;
}

export { VFS_ROOT_E_ID };
