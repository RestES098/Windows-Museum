/**
 * Phase 5C-1: Persistent Desktop Sticky Notes Store (`localStorage` `win_sim_sticky_notes_v1`)
 * Shared live across ALL 9 Windows eras, Desktop Sticky Notes Layer, Sticky Notes Manager,
 * and MobileMuseumCompanion Creative Studio!
 * Zero Unicode emojis.
 */
import { useEffect, useState } from 'react';
import { VFS_IDS } from '../kernel/vfs';
import { emitOsNotification } from './EraNotificationToast';
import { createFile as vfsCreateFile } from './vfsStore';

export type StickyColorId = 'yellow' | 'pink' | 'blue' | 'green' | 'purple' | 'charcoal';

export interface StickyNoteItem {
  id: string;
  title: string;
  body: string;
  color: StickyColorId;
  x: number;
  y: number;
  w: number;
  h: number;
  pinnedOnDesktop: boolean;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  checklist: boolean;
  updatedAt: number;
}

export const STICKY_STORAGE_KEY = 'win_sim_sticky_notes_v1';
export const STICKY_CHANGE_EVENT = 'wes:sticky-notes-change';
export const STICKY_MANAGER_EVENT = 'wes:open-sticky-notes';

const sessionForceShowEras = new Set<string>();

export function markStickyNotesOpenedForEra(era: string): void {
  sessionForceShowEras.add(era);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STICKY_CHANGE_EVENT));
  }
}

export function isStickyNotesForceShownForEra(era: string): boolean {
  return sessionForceShowEras.has(era);
}

const STARTER_LOCALIZED: Record<
  string,
  {
    en: { title: string; body: string };
    fa: { title: string; body: string };
  }
> = {
  'sticky-welcome-1': {
    en: {
      title: 'Windows Museum · Collector\'s Edition',
      body: '[ ] Welcome to Windows Museum · Collector\'s Edition!\n[ ] Drag files onto Desktop or MS Paint\n[ ] Press Alt+V for Clipboard History',
    },
    fa: {
      title: 'موزه ویندوز · نسخه کلکسیونی',
      body: '[ ] به موزه ویندوز خوش آمدید!\n[ ] فایل‌ها را روی دسکتاپ یا نقاشی بکشید\n[ ] با Alt+V تاریخچه کلیپ‌بورد را ببینید',
    },
  },
  'sticky-tip-2': {
    en: {
      title: 'Pro Tip',
      body: 'Right-click any file for era-authentic properties, or open Purble Place & Chess Titans in Vista/Win 7!',
    },
    fa: {
      title: 'نکته حرفه‌ای',
      body: 'روی هر فایل راست‌کلیک کنید تا ویژگی‌های همان نسل را ببینید، یا بازی‌های شطرنج و شیرینی‌پزی را در ویستا و ویندوز ۷ باز کنید!',
    },
  },
};

const KNOWN_LEGACY_BODIES = new Set<string>([
  '[ ] Try MS Paint Flood Fill & Filters\n[ ] Save art to C:\\Pictures\n[ ] Set painting as Wallpaper',
  'این یادداشت در تمام ۹ نسل ویندوز و موبایل ذخیره می‌ماند. می‌توانید رنگ، اندازه یا خروجی .txt آن را تغییر دهید!',
  STARTER_LOCALIZED['sticky-welcome-1'].en.body,
  STARTER_LOCALIZED['sticky-welcome-1'].fa.body,
  STARTER_LOCALIZED['sticky-tip-2'].en.body,
  STARTER_LOCALIZED['sticky-tip-2'].fa.body,
]);

export function getLocalizedStarterNoteText(
  note: StickyNoteItem,
  isFa: boolean,
): { title: string; body: string; isLocalizedStarter: boolean } {
  const entry = STARTER_LOCALIZED[note.id];
  if (entry && KNOWN_LEGACY_BODIES.has(note.body)) {
    const loc = isFa ? entry.fa : entry.en;
    return { title: loc.title, body: loc.body, isLocalizedStarter: true };
  }
  return { title: note.title, body: note.body, isLocalizedStarter: false };
}

export const STICKY_COLOR_META: Record<
  StickyColorId,
  { bg: string; bar: string; fg: string; border: string; dot: string; labelEn: string; labelFa: string }
> = {
  yellow: {
    bg: '#FFF6A0',
    bar: '#F5DF4D',
    fg: '#1F1B08',
    border: '#D6BF2A',
    dot: '#EAB308',
    labelEn: 'Yellow',
    labelFa: 'زرد',
  },
  pink: {
    bg: '#FFD6E7',
    bar: '#F9A8D4',
    fg: '#2D101E',
    border: '#E879A9',
    dot: '#EC4899',
    labelEn: 'Pink',
    labelFa: 'صورتی',
  },
  blue: {
    bg: '#CBEBFF',
    bar: '#7DD3FC',
    fg: '#0B2436',
    border: '#38BDF8',
    dot: '#0EA5E9',
    labelEn: 'Blue',
    labelFa: 'آبی',
  },
  green: {
    bg: '#CFF7D3',
    bar: '#86EFAC',
    fg: '#0E2912',
    border: '#4ADE80',
    dot: '#22C55E',
    labelEn: 'Green',
    labelFa: 'سبز',
  },
  purple: {
    bg: '#E6D6FF',
    bar: '#C4B5FD',
    fg: '#21133A',
    border: '#A78BFA',
    dot: '#8B5CF6',
    labelEn: 'Purple',
    labelFa: 'بنفش',
  },
  charcoal: {
    bg: '#2A2D34',
    bar: '#1F2228',
    fg: '#F1F5F9',
    border: '#475569',
    dot: '#334155',
    labelEn: 'Charcoal',
    labelFa: 'ذغالی',
  },
};

export const STICKY_COLOR_ORDER: StickyColorId[] = [
  'yellow', 'pink', 'blue', 'green', 'purple', 'charcoal',
];

function seedNotes(): StickyNoteItem[] {
  const now = Date.now();
  return [
    {
      id: 'sticky-welcome-1',
      title: STARTER_LOCALIZED['sticky-welcome-1'].en.title,
      body: STARTER_LOCALIZED['sticky-welcome-1'].en.body,
      color: 'yellow',
      x: 520,
      y: 120,
      w: 228,
      h: 196,
      pinnedOnDesktop: true,
      bold: false,
      italic: false,
      underline: false,
      checklist: true,
      updatedAt: now,
    },
    {
      id: 'sticky-tip-2',
      title: STARTER_LOCALIZED['sticky-tip-2'].en.title,
      body: STARTER_LOCALIZED['sticky-tip-2'].en.body,
      color: 'blue',
      x: 520,
      y: 334,
      w: 228,
      h: 170,
      pinnedOnDesktop: true,
      bold: false,
      italic: false,
      underline: false,
      checklist: false,
      updatedAt: now - 1000,
    },
  ];
}

function readNotes(): StickyNoteItem[] {
  try {
    const raw = localStorage.getItem(STICKY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (n): n is StickyNoteItem => n && typeof n.id === 'string' && typeof n.body === 'string',
        );
      }
    }
  } catch {
    /* ignore */
  }
  const initial = seedNotes();
  writeNotes(initial);
  return initial;
}

function writeNotes(notes: StickyNoteItem[]): void {
  try {
    localStorage.setItem(STICKY_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(STICKY_CHANGE_EVENT));
}

export function getStickyNotes(): StickyNoteItem[] {
  return readNotes();
}

export function createStickyNote(partial?: Partial<StickyNoteItem>): StickyNoteItem {
  const cur = readNotes();
  const offset = (cur.length % 6) * 26;
  const maxX = typeof window !== 'undefined' ? Math.max(20, window.innerWidth - 270) : 720;
  const next: StickyNoteItem = {
    id: `sticky-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: partial?.title ?? 'Note',
    body: partial?.body ?? '',
    color: partial?.color ?? STICKY_COLOR_ORDER[cur.length % 5],
    x: partial?.x ?? Math.min(maxX, 680 + offset),
    y: partial?.y ?? Math.min(360, 128 + offset),
    w: partial?.w ?? 228,
    h: partial?.h ?? 186,
    pinnedOnDesktop: partial?.pinnedOnDesktop ?? true,
    bold: partial?.bold ?? false,
    italic: partial?.italic ?? false,
    underline: partial?.underline ?? false,
    checklist: partial?.checklist ?? false,
    updatedAt: Date.now(),
  };
  writeNotes([next, ...cur]);
  return next;
}

export function updateStickyNote(id: string, patch: Partial<StickyNoteItem>): void {
  const cur = readNotes();
  const next = cur.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n));
  writeNotes(next);
}

export function deleteStickyNote(id: string): void {
  const cur = readNotes();
  writeNotes(cur.filter((n) => n.id !== id));
}

export function toggleStickyPin(id: string): void {
  const cur = readNotes();
  writeNotes(
    cur.map((n) =>
      n.id === id ? { ...n, pinnedOnDesktop: !n.pinnedOnDesktop, updatedAt: Date.now() } : n,
    ),
  );
}

export function exportStickyNoteToVfs(id: string, isFa = false): boolean {
  const note = readNotes().find((n) => n.id === id);
  if (!note) return false;
  const idx = Math.floor(Math.random() * 900 + 100);
  const fileName = `StickyNote_${idx}.txt`;
  const created = vfsCreateFile(VFS_IDS.desktop, fileName, note.body || note.title, 'text');
  if (created) {
    emitOsNotification({
      title: isFa ? 'یادداشت ذخیره شد' : 'Sticky Note Exported',
      body: isFa
        ? `فایل ${fileName} روی دسکتاپ ایجاد شد.`
        : `Saved ${fileName} to C:\\Desktop.`,
      appName: 'Sticky Notes',
      iconKind: 'system',
    });
    return true;
  }
  return false;
}

export function openStickyNotesManager(): void {
  window.dispatchEvent(new CustomEvent(STICKY_MANAGER_EVENT));
}

export function useStickyNotes(): StickyNoteItem[] {
  const [notes, setNotes] = useState<StickyNoteItem[]>(() => readNotes());
  useEffect(() => {
    const sync = () => setNotes(readNotes());
    window.addEventListener(STICKY_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(STICKY_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return notes;
}
