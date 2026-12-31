/**
 * Phase 5D-1: Ground-Up 9-Era Rich-Text WordPad (`write.exe` / `wordpad.exe`)
 * - 3 distinct era UIs: Win 1.0/3.1 Write -> Win 95/98/XP w/ Ruler -> Vista-11 Ribbon
 * - Strict HTML sanitizer (`sanitizeWordPadHtml`) allowing only safe formatting tags
 *   and inline `data:image/` pictures (zero XSS / script injection).
 * - Rich formatting: Bold, Italic, Underline, Strike, Sub/Sup, Fonts (incl. Vazirmatn),
 *   Size, Colors, Align, RTL/LTR toggle, Lists, Indent, Insert Picture (VFS / PC),
 *   Jalali/Gregorian Date & Time modal, Find & Replace, Zoom 50%-200%, Print.
 * - Full VFS `.rtf` / `.wri` / `.html` Open, Save, Save As & direct PC Export.
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { emitOsNotification } from '../system/EraNotificationToast';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';
import {
  createFile as vfsCreateFile,
  readFile as vfsReadFile,
  writeFile as vfsWriteFile,
} from '../system/vfsStore';
import { VfsFileDialog } from './explorer/VfsFileDialog';

export const WORDPAD_OPEN_EVENT = 'wes:open-wordpad';

export interface WordPadOpenPayload {
  nodeId?: string;
  fileName?: string;
  content?: string;
}

export function openWordPad(payload?: WordPadOpenPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<WordPadOpenPayload>(WORDPAD_OPEN_EVENT, { detail: payload ?? {} }));
}

const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'DIV',
  'SPAN',
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'STRIKE',
  'SUB',
  'SUP',
  'H1',
  'H2',
  'H3',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'FONT',
  'IMG',
]);

const ALLOWED_STYLE_PROPS = new Set([
  'color',
  'background-color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-align',
  'direction',
  'max-width',
  'margin',
  'margin-left',
  'margin-right',
  'border-radius',
]);

export function sanitizeWordPadHtml(raw: string): string {
  if (typeof DOMParser === 'undefined') return raw.replace(/<script[\s\S]*?<\/script>/gi, '');
  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, 'text/html');

  const cleanNode = (node: Node, depth = 0): Node | null => {
    if (depth > 48) return null;
    if (node.nodeType === Node.TEXT_NODE) return node.cloneNode(true);
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();
    if (!ALLOWED_TAGS.has(tag)) {
      const frag = doc.createDocumentFragment();
      for (const c of Array.from(el.childNodes)) {
        const cleaned = cleanNode(c, depth + 1);
        if (cleaned) frag.appendChild(cleaned);
      }
      return frag;
    }

    const out = doc.createElement(tag.toLowerCase());
    if (tag === 'IMG') {
      const src = el.getAttribute('src') ?? '';
      if (!src.startsWith('data:image/')) return null;
      out.setAttribute('src', src);
      out.setAttribute('alt', (el.getAttribute('alt') ?? 'Embedded image').slice(0, 80));
      out.setAttribute('style', 'max-width:100%;height:auto;border-radius:4px;margin:6px 0;');
      return out;
    }
    if (tag === 'FONT') {
      const color = el.getAttribute('color');
      const face = el.getAttribute('face');
      const size = el.getAttribute('size');
      if (color) out.setAttribute('color', color);
      if (face) out.setAttribute('face', face);
      if (size) out.setAttribute('size', size);
    }
    const dir = el.getAttribute('dir');
    if (dir === 'rtl' || dir === 'ltr') out.setAttribute('dir', dir);
    const align = el.getAttribute('align');
    if (align === 'left' || align === 'center' || align === 'right' || align === 'justify') {
      out.setAttribute('align', align);
    }
    const styleAttr = el.getAttribute('style');
    if (styleAttr) {
      const kept: string[] = [];
      for (const decl of styleAttr.split(';')) {
        const colon = decl.indexOf(':');
        if (colon === -1) continue;
        const prop = decl.slice(0, colon).trim().toLowerCase();
        const val = decl.slice(colon + 1).trim();
        if (!ALLOWED_STYLE_PROPS.has(prop)) continue;
        if (/url\s*\(|expression|javascript:/i.test(val)) continue;
        kept.push(`${prop}:${val}`);
      }
      if (kept.length > 0) out.setAttribute('style', kept.join(';'));
    }

    for (const c of Array.from(el.childNodes)) {
      const cleaned = cleanNode(c, depth + 1);
      if (cleaned) out.appendChild(cleaned);
    }
    return out;
  };

  const container = doc.createElement('div');
  for (const c of Array.from(doc.body.childNodes)) {
    const cleaned = cleanNode(c, 0);
    if (cleaned) container.appendChild(cleaned);
  }
  return container.innerHTML;
}

/** Converts minimal RTF payload or raw HTML/plain text into clean editable HTML */
function decodeDocumentToHtml(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '<p></p>';
  if (trimmed.startsWith('{\\rtf')) {
    // Support embedded HTML comment marker using linear-time lookup (avoids regex backtracking on large base64 images)
    const marker = '{\\*\\wmhtml ';
    const idx = trimmed.lastIndexOf(marker);
    if (idx >= 0) {
      const start = idx + marker.length;
      const end = trimmed.lastIndexOf('}}');
      if (end > start) {
        try {
          return sanitizeWordPadHtml(decodeURIComponent(trimmed.slice(start, end).trim()));
        } catch {
          /* fallback to RTF text decode */
        }
      }
    }
    const stripped = trimmed
      .replace(/\{\\fonttbl[\s\S]*?\}/g, '')
      .replace(/\{\\colortbl[\s\S]*?\}/g, '')
      .replace(/\\par\b/g, '\n')
      .replace(/\\line\b/g, '\n')
      .replace(/\\tab\b/g, '    ')
      .replace(/\\b\b/g, '')
      .replace(/\\i\b/g, '')
      .replace(/\\u(-?\d+)\??/g, (_, code) => {
        const n = Number(code);
        return String.fromCharCode(n < 0 ? n + 65536 : n);
      })
      .replace(/\\[a-z]+-?\d*\s?/gi, '')
      .replace(/[{}]/g, '');
    return stripped
      .split('\n')
      .map((line) => `<p>${line.replace(/</g, '&lt;').replace(/>/g, '&gt;') || '<br/>'}</p>`)
      .join('');
  }
  if (/<[a-z][\s\S]*>/i.test(trimmed)) {
    return sanitizeWordPadHtml(trimmed);
  }
  return trimmed
    .split(/\r?\n/)
    .map((line) => `<p>${line.replace(/</g, '&lt;').replace(/>/g, '&gt;') || '<br/>'}</p>`)
    .join('');
}

function encodeHtmlToRtf(html: string): string {
  const safe = sanitizeWordPadHtml(html);
  const textOnly = safe
    .replace(/<\/p>/gi, '\\par\n')
    .replace(/<br\s*\/?>/gi, '\\line\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
  let rtfEscaped = '';
  for (let i = 0; i < textOnly.length; i++) {
    const ch = textOnly[i];
    const code = textOnly.charCodeAt(i);
    if (ch === '\\' || ch === '{' || ch === '}') rtfEscaped += `\\${ch}`;
    else if (code > 127) rtfEscaped += `\\u${code}?`;
    else rtfEscaped += ch;
  }
  return `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Segoe UI;}{\\f1 Vazirmatn;}}\n\\fs22 ${rtfEscaped}\n{\\*\\wmhtml ${encodeURIComponent(safe)}}}`;
}

const FONT_FAMILIES = [
  'Vazirmatn',
  'Segoe UI',
  'Tahoma',
  'Times New Roman',
  'Georgia',
  'Courier New',
  'Arial',
];

const DEFAULT_DOC_HTML = `<h2 style="margin:0 0 8px 0;color:#0F172A;">Windows Museum · Collector's Edition — WordPad</h2><p>Welcome to the 9-era rich-text <b>WordPad</b> studio. You can format text, insert pictures from <i>Shared VFS</i> or your PC, toggle <b>RTL / LTR</b> with <b>Vazirmatn</b>, and save real <b>.rtf</b> documents.</p>`;

export const WordPadApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);

  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const win = useWindowDragResize({
    open: open && !minimized,
    defaultWidth: 920,
    defaultHeight: 620,
    minWidth: 380,
    minHeight: 300,
  });
  const [fileName, setFileName] = useState('Document.rtf');
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [ribbonTab, setRibbonTab] = useState<'home' | 'view'>('home');
  const [zoom, setZoom] = useState(100);
  const [showRuler, setShowRuler] = useState(true);
  const [wordWrap, setWordWrap] = useState(true);
  const [docDir, setDocDir] = useState<'ltr' | 'rtl'>(isFa ? 'rtl' : 'ltr');
  const [fontFamily, setFontFamily] = useState(isFa ? 'Vazirmatn' : 'Segoe UI');
  const [fontSize, setFontSize] = useState('3');
  const [textColor, setTextColor] = useState('#111827');
  const [highlightColor, setHighlightColor] = useState('#FEF08A');
  const [statusMsg, setStatusMsg] = useState('');
  const [wordCount, setWordCount] = useState(0);

  // Modals
  const [vfsDialog, setVfsDialog] = useState<'open' | 'save' | 'picture' | null>(null);
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');

  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingHtmlRef = useRef<string>(DEFAULT_DOC_HTML);
  const saveCurrentRef = useRef<(forceSaveAs?: boolean) => void>(() => {});

  const updateWordCount = useCallback(() => {
    const text = editorRef.current?.innerText ?? '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    setWordCount(words);
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<WordPadOpenPayload>).detail ?? {};
      setOpen(true);
      setMinimized(false);
      win.bringToFront();
      if (detail.nodeId) {
        const raw = vfsReadFile(detail.nodeId) ?? '';
        const html = decodeDocumentToHtml(raw);
        pendingHtmlRef.current = html;
        setActiveNodeId(detail.nodeId);
        setFileName(detail.fileName ?? 'Document.rtf');
        setDirty(false);
        if (editorRef.current) editorRef.current.innerHTML = html;
      } else if (typeof detail.content === 'string') {
        const html = decodeDocumentToHtml(detail.content);
        pendingHtmlRef.current = html;
        setActiveNodeId(null);
        setFileName(detail.fileName ?? 'Document.rtf');
        setDirty(false);
        if (editorRef.current) editorRef.current.innerHTML = html;
      }
      window.setTimeout(updateWordCount, 30);
    };
    const onRestore = () => setMinimized(false);
    window.addEventListener(WORDPAD_OPEN_EVENT, onOpen);
    window.addEventListener('wes:wordpad-restore', onRestore);
    return () => {
      window.removeEventListener(WORDPAD_OPEN_EVENT, onOpen);
      window.removeEventListener('wes:wordpad-restore', onRestore);
    };
  }, [updateWordCount]);

  useEffect(() => {
    const label = era === '1.0' || era === '3.1' ? 'Write' : 'WordPad';
    window.dispatchEvent(
      new CustomEvent('wes:standalone-tray-changed', {
        detail: { id: 'wordpad', title: label, open, minimized },
      }),
    );
  }, [era, open, minimized]);

  useEffect(() => {
    return () => {
      window.dispatchEvent(
        new CustomEvent('wes:standalone-tray-changed', {
          detail: { id: 'wordpad', title: 'Write', open: false, minimized: false },
        }),
      );
    };
  }, []);

  useEffect(() => {
    if (open && editorRef.current && !editorRef.current.innerHTML) {
      editorRef.current.innerHTML = pendingHtmlRef.current;
      updateWordCount();
    }
  }, [open, updateWordCount]);

  useEffect(() => {
    if (!open || vfsDialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveCurrentRef.current(e.shiftKey);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, vfsDialog]);

  if (!open || minimized) return null;

  const is16Bit = era === '1.0' || era === '3.1';
  const is9xOrXp = era === '95' || era === 'xp';
  const isRibbonEra = !is16Bit && !is9xOrXp;
  const isDark = (era === '10' || era === '11') && darkMode === 1;
  const isWin11 = era === '11';

  const exec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    try {
      document.execCommand(cmd, false, value);
    } catch {
      /* ignore unsupported execCommand */
    }
    setDirty(true);
    updateWordCount();
  };

  const insertHtmlAtCursor = (html: string) => {
    const clean = sanitizeWordPadHtml(html);
    editorRef.current?.focus();
    try {
      document.execCommand('insertHTML', false, clean);
    } catch {
      if (editorRef.current) editorRef.current.innerHTML += clean;
    }
    setDirty(true);
    updateWordCount();
  };

  const MAX_DOC_BYTES = 1_200_000;

  const notifyQuotaExceeded = () => {
    const msg = isFa
      ? 'حجم سند (به‌دلیل تصویر درج‌شده) از سقف ذخیره‌سازی محلی بیشتر است. تصویر کوچک‌تری انتخاب کنید یا از خروجی .HTML/.RTF استفاده کنید.'
      : 'Document size exceeds safe local storage quota (1.2 MB). Use a smaller image or export as .HTML/.RTF.';
    setStatusMsg(msg);
    emitOsNotification({
      title: isFa ? 'خطای سهمیه ذخیره‌سازی' : 'Storage Quota Limit',
      body: msg,
      appName: 'WordPad',
      iconKind: 'system',
    });
  };

  const saveCurrent = (forceSaveAs = false) => {
    const html = sanitizeWordPadHtml(editorRef.current?.innerHTML ?? '');
    const rtf = encodeHtmlToRtf(html);
    if (!forceSaveAs && activeNodeId) {
      if (rtf.length > MAX_DOC_BYTES) {
        notifyQuotaExceeded();
        return;
      }
      try {
        const ok = vfsWriteFile(activeNodeId, rtf);
        if (ok) {
          setDirty(false);
          setStatusMsg(isFa ? `ذخیره شد: ${fileName}` : `Saved ${fileName}`);
          return;
        }
      } catch {
        notifyQuotaExceeded();
        return;
      }
    }
    setVfsDialog('save');
  };
  saveCurrentRef.current = saveCurrent;

  const exportDownload = (fmt: 'rtf' | 'html') => {
    const html = sanitizeWordPadHtml(editorRef.current?.innerHTML ?? '');
    const content =
      fmt === 'rtf'
        ? encodeHtmlToRtf(html)
        : `<!doctype html><html dir="${docDir}"><head><meta charset="utf-8"><title>${fileName}</title></head><body style="font-family:${fontFamily},sans-serif;max-width:780px;margin:2rem auto;line-height:1.6;">${html}</body></html>`;
    const blob = new Blob([content], {
      type: fmt === 'rtf' ? 'application/rtf' : 'text/html;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const base = fileName.replace(/\.(rtf|wri|html|txt)$/i, '') || 'Document';
    a.download = `${base}.${fmt}`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMsg(isFa ? `خروجی ${fmt.toUpperCase()} دانلود شد.` : `Exported .${fmt} to PC.`);
  };

  const handlePcImageUpload = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        insertHtmlAtCursor(`<img src="${reader.result}" alt="${file.name.replace(/"/g, '')}" />`);
        setStatusMsg(isFa ? 'تصویر درج شد.' : 'Image inserted.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFindReplace = (all = false) => {
    if (!findText || !editorRef.current) return;
    const raw = editorRef.current.innerHTML;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, all ? 'gi' : 'i');
    if (!regex.test(raw)) {
      setStatusMsg(isFa ? 'موردی یافت نشد.' : 'Text not found.');
      return;
    }
    editorRef.current.innerHTML = sanitizeWordPadHtml(raw.replace(regex, replaceText));
    setDirty(true);
    setStatusMsg(isFa ? 'جایگزینی انجام شد.' : 'Replaced.');
  };

  const now = new Date();
  const dateFormats = [
    now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    now.toLocaleDateString('en-GB'),
    now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(now),
    new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now),
  ];

  const shellCls = is16Bit
    ? 'bg-white text-black border-2 border-black shadow-[4px_4px_0_#000] font-mono'
    : is9xOrXp
      ? era === 'xp'
        ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-md shadow-2xl'
        : 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-2xl'
      : isDark
        ? `bg-[#1F242D] text-slate-100 border border-white/15 shadow-2xl ${isWin11 ? 'rounded-xl' : 'rounded-none'}`
        : `bg-[#F5F7FA] text-slate-900 border border-slate-300 shadow-2xl ${isWin11 ? 'rounded-xl' : 'rounded-none'}`;

  const toolBtn = `min-h-[28px] min-w-[28px] px-1.5 py-0.5 text-[11px] font-semibold border cursor-pointer flex items-center justify-center ${
    isDark
      ? 'bg-white/8 hover:bg-white/15 border-white/15 text-slate-100 rounded'
      : is16Bit || era === '95'
        ? 'bg-[#C0C0C0] hover:bg-[#D4D4D4] border-t-white border-l-white border-r-[#404040] border-b-[#404040] text-black'
        : 'bg-white hover:bg-sky-50 border-slate-300 text-slate-900 rounded'
  }`;

  const titleLabel = is16Bit
    ? `Write - ${fileName}`
    : isFa
      ? `وردپد (WordPad) — ${fileName}${dirty ? ' *' : ''}`
      : `${fileName}${dirty ? ' *' : ''} — WordPad`;

  return (
    <div
      data-testid="wordpad-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className={`flex flex-col overflow-hidden text-xs ${shellCls}`}
    >
      {/* Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 select-none cursor-move"
          style={{
            background:
              era === '3.1'
                ? 'var(--title-active-bg, #000080)'
                : is16Bit
                  ? '#000000'
                  : era === '95'
                    ? '#000080'
                    : era === 'xp'
                      ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                      : isDark
                        ? '#181C23'
                        : '#E8EEF5',
            color:
              era === '3.1'
                ? 'var(--title-active-fg, #FFFFFF)'
                : is16Bit || is9xOrXp || isDark
                  ? '#FFFFFF'
                  : '#0F172A',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0" aria-hidden="true">
              <rect x="2" y="1.5" width="12" height="13" rx="1.5" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.2" />
              <path d="M4.5 5h7M4.5 8h7M4.5 11h4.5" stroke="#1D4ED8" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            <span className="font-semibold truncate">{titleLabel}</span>
          </div>
          <div className="flex items-center gap-1" data-no-drag="true">
            <button
              type="button"
              data-testid="wordpad-minimize-btn"
              onClick={() => setMinimized(true)}
              aria-label="Minimize WordPad"
              title={isFa ? 'کوچک‌سازی به نوار پایین' : 'Minimize to tray'}
              className="w-6 h-6 flex items-center justify-center hover:bg-white/20 rounded cursor-pointer"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.8">
                <path d="M1.5 7.5h7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={win.toggleMaximize}
              aria-label="Maximize WordPad"
              title={win.maximized ? 'Restore' : 'Maximize'}
              className="w-6 h-6 flex items-center justify-center hover:bg-white/20 rounded cursor-pointer"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4">
                <rect x="1.5" y="1.5" width="7" height="7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => {
                setMinimized(false);
                setOpen(false);
              }}
              aria-label="Close WordPad"
              className="w-6 h-6 flex items-center justify-center hover:bg-red-600 hover:text-white rounded cursor-pointer"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
                <path d="M2 2l6 6M8 2L2 8" />
              </svg>
            </button>
          </div>
        </div>

        {/* File & Ribbon Header */}
        <div
          className={`shrink-0 px-2.5 py-1 flex flex-wrap items-center gap-1.5 border-b ${
            isDark ? 'border-white/12 bg-[#232934]' : 'border-black/15 bg-white/75'
          }`}
        >
          <button type="button" className={toolBtn} onClick={() => setVfsDialog('open')}>
            {isFa ? 'باز کردن' : 'Open'}
          </button>
          <button type="button" className={toolBtn} onClick={() => saveCurrent(false)}>
            {isFa ? 'ذخیره' : 'Save'}
          </button>
          <button type="button" className={toolBtn} onClick={() => saveCurrent(true)}>
            {isFa ? 'ذخیره به نام' : 'Save As'}
          </button>
          <button type="button" className={toolBtn} onClick={() => exportDownload('rtf')}>
            .RTF
          </button>
          <button type="button" className={toolBtn} onClick={() => exportDownload('html')}>
            .HTML
          </button>
          <button type="button" className={toolBtn} onClick={() => window.print()}>
            {isFa ? 'چاپ' : 'Print'}
          </button>

          {isRibbonEra && (
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRibbonTab('home')}
                className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  ribbonTab === 'home' ? 'bg-[#0067C0] text-white' : 'hover:bg-black/10'
                }`}
              >
                {isFa ? 'صفحه اصلی' : 'Home'}
              </button>
              <button
                type="button"
                onClick={() => setRibbonTab('view')}
                className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  ribbonTab === 'view' ? 'bg-[#0067C0] text-white' : 'hover:bg-black/10'
                }`}
              >
                {isFa ? 'نمایش' : 'View'}
              </button>
            </div>
          )}
        </div>

        {/* Formatting Toolbar / Ribbon */}
        {(!isRibbonEra || ribbonTab === 'home') ? (
          <div
            className={`shrink-0 px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 border-b ${
              isDark ? 'border-white/12 bg-[#1D222B]' : 'border-black/15 bg-slate-100/90'
            }`}
          >
            <select
              value={fontFamily}
              onChange={(e) => {
                setFontFamily(e.target.value);
                exec('fontName', e.target.value);
              }}
              aria-label="Font family"
              className={`h-7 px-1.5 border text-[11px] ${
                isDark ? 'bg-[#14181F] border-white/15 text-slate-100' : 'bg-white border-slate-300 text-black'
              }`}
            >
              {FONT_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select
              value={fontSize}
              onChange={(e) => {
                setFontSize(e.target.value);
                exec('fontSize', e.target.value);
              }}
              aria-label="Font size"
              className={`h-7 px-1 border text-[11px] ${
                isDark ? 'bg-[#14181F] border-white/15 text-slate-100' : 'bg-white border-slate-300 text-black'
              }`}
            >
              {['1', '2', '3', '4', '5', '6', '7'].map((sz) => (
                <option key={sz} value={sz}>
                  {sz === '1' ? '8' : sz === '2' ? '10' : sz === '3' ? '12' : sz === '4' ? '14' : sz === '5' ? '18' : sz === '6' ? '24' : '32'}
                </option>
              ))}
            </select>

            <button type="button" className={`${toolBtn} font-black`} onClick={() => exec('bold')} title="Bold">B</button>
            <button type="button" className={`${toolBtn} italic`} onClick={() => exec('italic')} title="Italic">I</button>
            <button type="button" className={`${toolBtn} underline`} onClick={() => exec('underline')} title="Underline">U</button>
            {!is16Bit && (
              <>
                <button type="button" className={`${toolBtn} line-through`} onClick={() => exec('strikeThrough')} title="Strike">S</button>
                <button type="button" className={toolBtn} onClick={() => exec('subscript')} title="Subscript">x2</button>
                <button type="button" className={toolBtn} onClick={() => exec('superscript')} title="Superscript">x^2</button>
              </>
            )}

            <label className="inline-flex items-center gap-1 text-[10px] cursor-pointer" title="Text color">
              <span>A</span>
              <input
                type="color"
                value={textColor}
                onChange={(e) => {
                  setTextColor(e.target.value);
                  exec('foreColor', e.target.value);
                }}
                className="w-5 h-5 border-0 cursor-pointer bg-transparent"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-[10px] cursor-pointer" title="Highlight">
              <span>Hi</span>
              <input
                type="color"
                value={highlightColor}
                onChange={(e) => {
                  setHighlightColor(e.target.value);
                  exec('hiliteColor', e.target.value);
                }}
                className="w-5 h-5 border-0 cursor-pointer bg-transparent"
              />
            </label>

            <button type="button" className={toolBtn} onClick={() => exec('justifyLeft')} title="Align Left">L</button>
            <button type="button" className={toolBtn} onClick={() => exec('justifyCenter')} title="Align Center">C</button>
            <button type="button" className={toolBtn} onClick={() => exec('justifyRight')} title="Align Right">R</button>
            <button
              type="button"
              className={toolBtn}
              onClick={() => setDocDir((d) => (d === 'rtl' ? 'ltr' : 'rtl'))}
              title="Toggle RTL / LTR"
            >
              {docDir.toUpperCase()}
            </button>
            <button type="button" className={toolBtn} onClick={() => exec('insertUnorderedList')} title="Bullet List">UL</button>
            <button type="button" className={toolBtn} onClick={() => exec('insertOrderedList')} title="Numbered List">OL</button>
            <button type="button" className={toolBtn} onClick={() => exec('outdent')} title="Outdent">&lt;-</button>
            <button type="button" className={toolBtn} onClick={() => exec('indent')} title="Indent">-&gt;</button>

            <button type="button" className={toolBtn} onClick={() => setVfsDialog('picture')}>
              {isFa ? 'تصویر VFS' : 'VFS Pic'}
            </button>
            <button type="button" className={toolBtn} onClick={() => fileInputRef.current?.click()}>
              {isFa ? 'عکس سیستم' : 'PC Pic'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handlePcImageUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button type="button" className={toolBtn} onClick={() => setDateModalOpen(true)}>
              {isFa ? 'تاریخ/ساعت' : 'Date'}
            </button>
            <button type="button" className={toolBtn} onClick={() => setFindOpen((v) => !v)}>
              {isFa ? 'یافتن' : 'Find'}
            </button>
          </div>
        ) : (
          <div
            className={`shrink-0 px-3 py-1.5 flex flex-wrap items-center gap-3 border-b ${
              isDark ? 'border-white/12 bg-[#1D222B]' : 'border-black/15 bg-slate-100/90'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="opacity-70">{isFa ? 'بزرگ‌نمایی:' : 'Zoom:'}</span>
              <button type="button" className={toolBtn} onClick={() => setZoom((z) => Math.max(50, z - 10))}>-</button>
              <span className="font-mono w-10 text-center">{zoom}%</span>
              <button type="button" className={toolBtn} onClick={() => setZoom((z) => Math.min(200, z + 10))}>+</button>
              <button type="button" className={toolBtn} onClick={() => setZoom(100)}>100%</button>
            </div>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showRuler} onChange={(e) => setShowRuler(e.target.checked)} />
              <span>{isFa ? 'خط‌کش' : 'Ruler'}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={wordWrap} onChange={(e) => setWordWrap(e.target.checked)} />
              <span>{isFa ? 'شکستن خط' : 'Word wrap'}</span>
            </label>
          </div>
        )}

        {/* Find / Replace Strip */}
        {findOpen && (
          <div className="shrink-0 px-3 py-1.5 bg-amber-50 text-black border-b border-amber-300 flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              placeholder={isFa ? 'جستجو...' : 'Find text...'}
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              className="px-2 py-0.5 bg-white border border-slate-400 text-[11px]"
            />
            <input
              type="text"
              placeholder={isFa ? 'جایگزینی با...' : 'Replace with...'}
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              className="px-2 py-0.5 bg-white border border-slate-400 text-[11px]"
            />
            <button type="button" onClick={() => handleFindReplace(false)} className="px-2 py-0.5 bg-sky-600 text-white rounded cursor-pointer text-[11px]">
              {isFa ? 'جایگزین' : 'Replace'}
            </button>
            <button type="button" onClick={() => handleFindReplace(true)} className="px-2 py-0.5 bg-slate-700 text-white rounded cursor-pointer text-[11px]">
              {isFa ? 'همه' : 'Replace All'}
            </button>
            <button type="button" onClick={() => setFindOpen(false)} className="px-1.5 py-0.5 cursor-pointer font-bold">
              ×
            </button>
          </div>
        )}

        {/* Authentic Ruler */}
        {showRuler && !is16Bit && (
          <div
            className={`shrink-0 h-5 px-4 flex items-end justify-between font-mono text-[9px] border-b select-none ${
              isDark ? 'bg-[#262D38] border-white/10 text-slate-400' : 'bg-white border-slate-300 text-slate-500'
            }`}
            dir="ltr"
          >
            {Array.from({ length: 13 }, (_, i) => (
              <div key={i} className="flex flex-col items-center">
                <span>{i}</span>
                <span className="w-px h-1.5 bg-current opacity-55" />
              </div>
            ))}
          </div>
        )}

        {/* Editable Paper Canvas */}
        <div
          className={`flex-1 min-h-0 overflow-auto p-3 sm:p-6 ${
            isDark ? 'bg-[#12161C]' : 'bg-[#CBD5E1]/70'
          }`}
        >
          <div
            className="mx-auto bg-white text-slate-900 shadow-lg border border-slate-300 min-h-[420px] p-6 sm:p-8"
            style={{
              maxWidth: wordWrap ? '780px' : 'none',
              width: wordWrap ? '100%' : '1100px',
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top center',
            }}
          >
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              dir={docDir}
              data-testid="wordpad-editor"
              onInput={() => {
                setDirty(true);
                updateWordCount();
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
                const sel = window.getSelection();
                if (!sel || sel.rangeCount === 0) return;
                const node = sel.anchorNode;
                if (!node || node.nodeType !== Node.TEXT_NODE) return;
                const text = node.textContent ?? '';
                const m = text.trim().match(/^=(rand|lorem)(?:\((\d+)?(?:,(\d+))?\))?$/i);
                if (!m) return;
                e.preventDefault();
                const kind = m[1].toLowerCase();
                const pCount = Math.max(1, Math.min(8, Number(m[2]) || 3));
                const sCount = Math.max(1, Math.min(6, Number(m[3]) || 3));
                const sentence =
                  kind === 'rand'
                    ? 'The quick brown fox jumps over the lazy dog.'
                    : 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';
                const html = Array.from({ length: pCount }, () => `<p>${Array(sCount).fill(sentence).join(' ')}</p>`).join('');
                node.textContent = '';
                insertHtmlAtCursor(html);
                setStatusMsg(
                  isFa
                    ? `ترفند مخفی =${kind}() با ${pCount} پاراگراف اعمال شد!`
                    : `Expanded =${kind}(${pCount},${sCount}) classic Microsoft sample text!`,
                );
              }}
              className="outline-none min-h-[360px] text-[14px] leading-relaxed select-text"
              style={{ fontFamily: `${fontFamily}, Vazirmatn, Segoe UI, sans-serif` }}
            />
          </div>
        </div>

        {/* Status Bar */}
        <div
          className={`shrink-0 px-3 py-1 pe-5 border-t flex items-center justify-between text-[11px] ${
            isDark ? 'border-white/12 bg-[#1A1F27] text-slate-300' : 'border-black/15 bg-slate-100 text-slate-700'
          }`}
        >
          <span>
            {isFa ? `${wordCount} واژه` : `${wordCount} words`} · {zoom}% · {docDir.toUpperCase()}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold truncate max-w-[60%]">
            {statusMsg || (dirty ? (isFa ? 'تغییرات ذخیره نشده' : 'Modified') : (isFa ? 'آماده' : 'Ready'))}
          </span>
        </div>

        {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light={isDark} />}

      {/* Date / Time Picker Modal */}
      {dateModalOpen && (
        <div
          className="fixed inset-0 bg-black/45 flex items-center justify-center p-3 pointer-events-auto"
          style={{ zIndex: win.zIndex + 2 }}
          onPointerDown={() => setDateModalOpen(false)}
        >
          <div
            className="w-80 max-w-full bg-white text-slate-900 border border-slate-400 rounded-lg shadow-2xl p-3.5 space-y-2.5 text-xs"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold">
              {isFa ? 'درج تاریخ و ساعت (میلادی / شمسی)' : 'Insert Date and Time (Gregorian / Jalali)'}
            </div>
            <div className="space-y-1">
              {dateFormats.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => {
                    insertHtmlAtCursor(`<span>${fmt} </span>`);
                    setDateModalOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded border border-slate-200 hover:bg-sky-50 hover:border-sky-400 cursor-pointer"
                >
                  {fmt}
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDateModalOpen(false)}
                className="px-3 py-1 bg-slate-200 rounded cursor-pointer font-semibold"
              >
                {isFa ? 'بستن' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VFS Open / Save / Insert Picture Dialog */}
      {vfsDialog && (
        <VfsFileDialog
          open
          mode={vfsDialog === 'save' ? 'save' : 'open'}
          era={era}
          darkMode={isDark}
          isFa={isFa}
          initialDirId={vfsDialog === 'picture' ? VFS_IDS.pictures : VFS_IDS.documents}
          defaultFileName={fileName}
          filter={vfsDialog === 'picture' ? 'image' : 'all'}
          onCancel={() => setVfsDialog(null)}
          onConfirm={({ nodeId, parentId, fileName: chosenName }) => {
            if (vfsDialog === 'open' && nodeId) {
              const raw = vfsReadFile(nodeId) ?? '';
              const html = decodeDocumentToHtml(raw);
              if (editorRef.current) editorRef.current.innerHTML = html;
              pendingHtmlRef.current = html;
              setActiveNodeId(nodeId);
              setFileName(chosenName);
              setDirty(false);
              updateWordCount();
            } else if (vfsDialog === 'picture' && nodeId) {
              const dataUrl = vfsReadFile(nodeId) ?? '';
              if (dataUrl.startsWith('data:image/')) {
                insertHtmlAtCursor(`<img src="${dataUrl}" alt="${chosenName.replace(/"/g, '')}" />`);
              } else {
                setStatusMsg(isFa ? 'فایل تصویر معتبر نیست.' : 'Selected file is not an embedded image.');
              }
            } else if (vfsDialog === 'save') {
              const finalName = /\.(rtf|wri|html|txt)$/i.test(chosenName) ? chosenName : `${chosenName}.rtf`;
              const html = sanitizeWordPadHtml(editorRef.current?.innerHTML ?? '');
              const content = finalName.toLowerCase().endsWith('.html') ? html : encodeHtmlToRtf(html);
              if (content.length > MAX_DOC_BYTES) {
                notifyQuotaExceeded();
                setVfsDialog(null);
                return;
              }
              try {
                if (nodeId) {
                  vfsWriteFile(nodeId, content);
                  setActiveNodeId(nodeId);
                } else {
                  const created = vfsCreateFile(parentId, finalName, content, 'text');
                  if (created) setActiveNodeId(created.id);
                }
                setFileName(finalName);
                setDirty(false);
                setStatusMsg(isFa ? `ذخیره شد: ${finalName}` : `Saved ${finalName}`);
                emitOsNotification({
                  title: isFa ? 'سند در VFS ذخیره شد' : 'Document Saved to VFS',
                  body: finalName,
                  appName: 'WordPad',
                  iconKind: 'system',
                });
              } catch {
                notifyQuotaExceeded();
              }
            }
            setVfsDialog(null);
          }}
        />
      )}
    </div>
  );
};
