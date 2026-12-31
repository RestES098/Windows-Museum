/**
 * Phase 5E-2: Persistent Reactive OS Clipboard History Store (`win_sim_clipboard_v1`)
 * - Max 20 items (pinned items survive Clear All!).
 * - Supports both text snippets & image dataURLs (from Snipping Tool / Paint).
 * - Cached immutable snapshot for safe `useSyncExternalStore` usage.
 * - Captures `document` `'copy'` events globally (idempotent init).
 * - Zero Unicode emojis.
 */
import { useSyncExternalStore } from 'react';

export const CLIPBOARD_STORAGE_KEY = 'win_sim_clipboard_v1';
export const CLIPBOARD_TOGGLE_EVENT = 'wes:toggle-clipboard-history';
export const CLIPBOARD_OPEN_EVENT = 'wes:open-clipboard-history';
export const CLIPBOARD_PUSH_TEXT_EVENT = 'wes:push-clipboard-text';

export interface ClipboardItem {
  id: string;
  kind: 'text' | 'image';
  text?: string;
  imageDataUrl?: string;
  label: string;
  sourceApp: string;
  createdAt: number;
  pinned: boolean;
}

const MAX_ITEMS = 20;

const SEED_ITEMS: ClipboardItem[] = [
  {
    id: 'clip-seed-1',
    kind: 'text',
    text: 'Windows Museum · Collector\'s Edition — Press Alt+V anytime to open Clipboard History!',
    label: 'Windows Museum Tip',
    sourceApp: 'System',
    createdAt: Date.now() - 120000,
    pinned: true,
  },
  {
    id: 'clip-seed-2',
    kind: 'text',
    text: 'dir C:\\Documents && type Welcome_Note.txt',
    label: 'MS-DOS Snippet',
    sourceApp: 'Terminal',
    createdAt: Date.now() - 60000,
    pinned: false,
  },
];

let cachedItems: ClipboardItem[] | null = null;
const listeners = new Set<() => void>();
let captureInitialized = false;

function loadFromStorage(): ClipboardItem[] {
  if (typeof window === 'undefined') return SEED_ITEMS;
  try {
    const raw = localStorage.getItem(CLIPBOARD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(
            (x): x is ClipboardItem =>
              Boolean(x) &&
              typeof x.id === 'string' &&
              (x.kind === 'text' || x.kind === 'image') &&
              typeof x.label === 'string',
          )
          .slice(0, MAX_ITEMS);
      }
    }
  } catch {
    /* ignore storage error */
  }
  return SEED_ITEMS.map((item) => ({ ...item }));
}

export function getClipboardItems(): ClipboardItem[] {
  if (!cachedItems) {
    cachedItems = loadFromStorage();
  }
  return cachedItems;
}

function saveAndEmit(next: ClipboardItem[]): void {
  const trimmed = next.slice(0, MAX_ITEMS);
  cachedItems = trimmed;
  try {
    localStorage.setItem(CLIPBOARD_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    /* ignore quota errors when storing large images */
  }
  listeners.forEach((cb) => cb());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useClipboardHistory(): ClipboardItem[] {
  return useSyncExternalStore(subscribe, getClipboardItems, getClipboardItems);
}

export function pushClipboardText(text: string, sourceApp = 'Desktop'): void {
  const clean = text.trim();
  if (!clean) return;
  const cur = getClipboardItems();
  const deduped = cur.filter((item) => !(item.kind === 'text' && item.text === clean));
  const next: ClipboardItem = {
    id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'text',
    text: clean.slice(0, 2000),
    label: clean.replace(/\s+/g, ' ').slice(0, 42),
    sourceApp,
    createdAt: Date.now(),
    pinned: false,
  };
  saveAndEmit([next, ...deduped]);
}

export function pushClipboardImage(
  imageDataUrl: string,
  label = 'Screen Snip',
  sourceApp = 'Snipping Tool',
): void {
  if (!imageDataUrl.startsWith('data:image/')) return;
  const cur = getClipboardItems();
  const next: ClipboardItem = {
    id: `clip-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'image',
    imageDataUrl,
    label,
    sourceApp,
    createdAt: Date.now(),
    pinned: false,
  };
  saveAndEmit([next, ...cur]);
}

export function toggleClipboardPin(id: string): void {
  const cur = getClipboardItems();
  saveAndEmit(cur.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item)));
}

export function removeClipboardItem(id: string): void {
  const cur = getClipboardItems();
  saveAndEmit(cur.filter((item) => item.id !== id));
}

export function clearUnpinnedClipboard(): void {
  const cur = getClipboardItems();
  saveAndEmit(cur.filter((item) => item.pinned));
}

export function openClipboardHistory(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CLIPBOARD_OPEN_EVENT));
}

export function toggleClipboardHistory(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CLIPBOARD_TOGGLE_EVENT));
}

export function initClipboardCopyCapture(): () => void {
  if (typeof document === 'undefined' || captureInitialized) {
    return () => {};
  }
  captureInitialized = true;

  const onCopy = () => {
    try {
      const sel = window.getSelection?.()?.toString() ?? '';
      const active = document.activeElement;
      if (
        !sel &&
        active &&
        (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)
      ) {
        const start = active.selectionStart ?? 0;
        const end = active.selectionEnd ?? 0;
        if (end > start) {
          pushClipboardText(active.value.slice(start, end), 'Input Field');
          return;
        }
      }
      if (sel.trim().length > 0) {
        pushClipboardText(sel, 'OS Selection');
      }
    } catch {
      /* ignore copy capture error */
    }
  };

  const onCustomPush = (ev: Event) => {
    const detail = (ev as CustomEvent<{ text?: string; sourceApp?: string }>).detail;
    if (detail?.text) {
      pushClipboardText(detail.text, detail.sourceApp ?? 'System');
    }
  };

  document.addEventListener('copy', onCopy);
  window.addEventListener(CLIPBOARD_PUSH_TEXT_EVENT, onCustomPush);

  return () => {
    document.removeEventListener('copy', onCopy);
    window.removeEventListener(CLIPBOARD_PUSH_TEXT_EVENT, onCustomPush);
    captureInitialized = false;
  };
}
