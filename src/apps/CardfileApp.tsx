/**
 * Phase 5E-1: Authentic `Cardfile` (`cardfile.exe` — Win 1.0 / 3.1)
 * - Overlapping diagonal Rolodex index card stack + List View toggle
 * - Wired to Shared VFS (`.crd` JSON files via `VfsFileDialog`), auto-loads `Contacts_1992.crd`
 * - Add / Edit Index / Delete / Duplicate / Alphabetical Sort / Search
 * - `F5` Autodial synthesizes REAL dual-tone DTMF telephone frequencies via `playDtmfDigit`!
 * - Zero Unicode emojis.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { playDtmfDigit } from '../system/arcadeScoresStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import {
  createFile as vfsCreateFile,
  readFile as vfsReadFile,
  useVfs,
  writeFile as vfsWriteFile,
} from '../system/vfsStore';
import { VfsFileDialog } from './explorer/VfsFileDialog';

export const CARDFILE_OPEN_EVENT = 'wes:open-cardfile';

export interface CardfileOpenPayload {
  nodeId?: string;
  fileName?: string;
}

export function openCardfile(payload?: CardfileOpenPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<CardfileOpenPayload>(CARDFILE_OPEN_EVENT, { detail: payload ?? {} }),
  );
}

export interface RolodexCard {
  id: string;
  index: string;
  phone: string;
  body: string;
}

const DEFAULT_CARDS: RolodexCard[] = [
  { id: 'c1', index: 'Museum Helpdesk', phone: '555-0195', body: 'Windows Museum · Collector\'s Edition Curator Desk\nAsk about hidden Easter eggs & Quests!' },
  { id: 'c2', index: 'BBS Dial-Up 1985', phone: '555-2400', body: '2400 BAUD Hayes-compatible line.\nOpen Win 1.0 Browser to dial in.' },
  { id: 'c3', index: 'ISP 56k Support', phone: '555-5600', body: 'V.90 Modem Line — do not pick up the kitchen phone while downloading!' },
  { id: 'c4', index: 'Redmond Time Check', phone: '555-1992', body: 'Windows 3.1 shipped April 6, 1992 with TrueType fonts & Minesweeper.' },
  { id: 'c5', index: 'Pizza Hotline 1998', phone: '555-1337', body: 'Late-night LAN party supply line.\nExtra cheese, 0% packet loss.' },
];

function parseCrd(raw: string): RolodexCard[] {
  try {
    const p = JSON.parse(raw) as unknown;
    if (Array.isArray(p)) {
      return p
        .filter((x): x is Partial<RolodexCard> => Boolean(x && typeof x === 'object'))
        .map((x, i) => ({
          id: typeof x.id === 'string' ? x.id : `c-${i}-${Date.now()}`,
          index: typeof x.index === 'string' ? x.index : 'Untitled',
          phone: typeof x.phone === 'string' ? x.phone : '',
          body: typeof x.body === 'string' ? x.body : '',
        }));
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_CARDS;
}

export const CardfileSurface: React.FC<{
  compact?: boolean;
  initialNodeId?: string;
  initialFileName?: string;
}> = ({ compact = false, initialNodeId, initialFileName }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const { nodes } = useVfs();

  const [cards, setCards] = useState<RolodexCard[]>(DEFAULT_CARDS);
  const [activeId, setActiveId] = useState<string>(DEFAULT_CARDS[0].id);
  const [nodeId, setNodeId] = useState<string | null>(initialNodeId ?? null);
  const [fileName, setFileName] = useState(initialFileName ?? 'Contacts_1992.crd');
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [search, setSearch] = useState('');
  const [dialing, setDialing] = useState<string | null>(null);
  const [vfsDialog, setVfsDialog] = useState<'open' | 'save' | null>(null);

  const dialTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      dialTimersRef.current.forEach((t) => window.clearTimeout(t));
      dialTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (initialNodeId) {
      const raw = vfsReadFile(initialNodeId);
      if (raw) {
        const parsed = parseCrd(raw);
        setCards(parsed);
        setActiveId(parsed[0]?.id ?? '');
        setNodeId(initialNodeId);
        setFileName(initialFileName ?? 'Contacts.crd');
        return;
      }
    }
    const seed = Object.values(nodes).find(
      (n) => n.kind === 'file' && n.name.toLowerCase() === 'contacts_1992.crd',
    );
    if (seed) {
      const parsed = parseCrd(seed.content ?? '');
      setCards(parsed);
      setActiveId(parsed[0]?.id ?? '');
      setNodeId(seed.id);
      setFileName(seed.name);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialNodeId, initialFileName]);

  const sortedFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...cards]
      .filter((c) => !q || c.index.toLowerCase().includes(q) || c.body.toLowerCase().includes(q) || c.phone.includes(q))
      .sort((a, b) => a.index.localeCompare(b.index));
  }, [cards, search]);

  const activeCard = sortedFiltered.find((c) => c.id === activeId) ?? sortedFiltered[0] ?? null;

  const autodial = (phone: string) => {
    const digits = phone.replace(/[^0-9*#]/g, '');
    if (!digits) return;
    dialTimersRef.current.forEach((t) => window.clearTimeout(t));
    dialTimersRef.current = [];
    setDialing(`Dialing ${digits}...`);
    digits.split('').forEach((ch, idx) => {
      const tid = window.setTimeout(() => {
        playDtmfDigit(ch, 0.14);
        setDialing(`DTMF: ${digits.slice(0, idx + 1)}`);
      }, idx * 190);
      dialTimersRef.current.push(tid);
    });
    const endTid = window.setTimeout(() => setDialing(null), digits.length * 190 + 700);
    dialTimersRef.current.push(endTid);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F5' && activeCard?.phone) {
        e.preventDefault();
        autodial(activeCard.phone);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCard]);

  const addCard = () => {
    const created: RolodexCard = {
      id: `c-${Date.now()}`,
      index: isFa ? 'کارت جدید' : 'New Contact',
      phone: '555-0100',
      body: '',
    };
    setCards((prev) => [...prev, created]);
    setActiveId(created.id);
  };

  const duplicateCard = () => {
    if (!activeCard) return;
    const copy: RolodexCard = {
      ...activeCard,
      id: `c-${Date.now()}`,
      index: `${activeCard.index} (Copy)`,
    };
    setCards((prev) => [...prev, copy]);
    setActiveId(copy.id);
  };

  const deleteCard = () => {
    if (!activeCard) return;
    setCards((prev) => prev.filter((c) => c.id !== activeCard.id));
  };

  const updateActive = (patch: Partial<RolodexCard>) => {
    if (!activeCard) return;
    setCards((prev) => prev.map((c) => (c.id === activeCard.id ? { ...c, ...patch } : c)));
  };

  const saveQuick = () => {
    const serialized = JSON.stringify(cards, null, 2);
    if (nodeId) {
      vfsWriteFile(nodeId, serialized);
      emitOsNotification({
        title: isFa ? 'فایل Cardfile ذخیره شد' : 'Cardfile Saved',
        body: fileName,
        appName: 'Cardfile',
        iconKind: 'system',
      });
      return;
    }
    setVfsDialog('save');
  };

  return (
    <div data-testid="cardfile-surface" className="flex-1 min-h-0 flex flex-col bg-[#DFDFDF] text-black text-xs select-none overflow-hidden">
      {/* Toolbar */}
      <div className="shrink-0 p-1.5 bg-[#C0C0C0] border-b border-black flex flex-wrap items-center gap-1">
        <button type="button" onClick={addCard} className={`px-2 py-1 bg-white border border-black cursor-pointer font-semibold ${compact ? 'min-h-[38px]' : ''}`}>
          {isFa ? '+ کارت' : '+ Add'}
        </button>
        <button type="button" onClick={duplicateCard} className={`px-2 py-1 bg-white border border-black cursor-pointer ${compact ? 'min-h-[38px]' : ''}`}>
          {isFa ? 'کپی' : 'Dup'}
        </button>
        <button type="button" onClick={deleteCard} className={`px-2 py-1 bg-white border border-black cursor-pointer text-red-700 ${compact ? 'min-h-[38px]' : ''}`}>
          {isFa ? 'حذف' : 'Del'}
        </button>
        <button
          type="button"
          onClick={() => activeCard && autodial(activeCard.phone)}
          className={`px-2.5 py-1 bg-[#008080] text-white border border-black cursor-pointer font-bold ${compact ? 'min-h-[38px]' : ''}`}
        >
          {isFa ? 'شماره‌گیری (F5)' : 'Dial (F5)'}
        </button>
        <button type="button" onClick={() => setViewMode((m) => (m === 'card' ? 'list' : 'card'))} className={`px-2 py-1 bg-white border border-black cursor-pointer ${compact ? 'min-h-[38px]' : ''}`}>
          {viewMode === 'card' ? 'List' : 'Cards'}
        </button>
        {!compact && (
          <>
            <button type="button" onClick={() => setVfsDialog('open')} className="px-2 py-1 bg-white border border-black cursor-pointer">
              Open
            </button>
            <button type="button" onClick={saveQuick} className="px-2 py-1 bg-white border border-black cursor-pointer font-semibold">
              Save .crd
            </button>
          </>
        )}
      </div>

      {/* Search & Status */}
      <div className="shrink-0 px-2 py-1 bg-white border-b border-black flex items-center gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isFa ? 'جستجو در کارت‌ها...' : 'Search index or phone...'}
          className="flex-1 min-w-0 px-2 py-0.5 border border-black/50 outline-none text-[11px] select-text"
        />
        <span className="font-mono text-[10px] opacity-75">
          {sortedFiltered.length} card(s)
        </span>
      </div>

      {dialing && (
        <div className="shrink-0 px-3 py-1 bg-emerald-700 text-white font-mono text-[11px] font-bold flex items-center justify-between">
          <span>{dialing}</span>
          <span>DTMF</span>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-auto p-3">
        {viewMode === 'list' ? (
          <div className="bg-white border border-black divide-y divide-slate-200">
            {sortedFiltered.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setActiveId(c.id);
                  setViewMode('card');
                }}
                className={`w-full px-3 py-2 flex items-center justify-between text-start cursor-pointer ${
                  activeCard?.id === c.id ? 'bg-[#000080] text-white' : 'hover:bg-sky-50'
                }`}
              >
                <span className="font-semibold truncate">{c.index}</span>
                <span className="font-mono text-[10.5px] opacity-80">{c.phone}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Overlapping Rolodex Tabs */}
            <div className="flex flex-wrap gap-1">
              {sortedFiltered.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`px-2 py-1 border border-black text-[10.5px] font-mono cursor-pointer ${
                    activeCard?.id === c.id
                      ? 'bg-[#FFFFE1] font-bold shadow-[2px_2px_0_#000]'
                      : 'bg-[#E5E7EB] hover:bg-white'
                  }`}
                >
                  {c.index}
                </button>
              ))}
            </div>

            {activeCard && (
              <div className="bg-[#FFFFE1] border-2 border-black shadow-[4px_4px_0_#000] p-3 space-y-2 font-mono">
                <div className="border-b-2 border-black pb-1.5 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activeCard.index}
                    onChange={(e) => updateActive({ index: e.target.value })}
                    className="flex-1 min-w-[140px] bg-transparent font-bold text-sm outline-none select-text"
                    aria-label="Card index title"
                  />
                  <input
                    type="text"
                    value={activeCard.phone}
                    onChange={(e) => updateActive({ phone: e.target.value })}
                    placeholder="555-0100"
                    className="w-28 bg-white border border-black px-1.5 py-0.5 text-[11px] outline-none select-text"
                    aria-label="Card phone number"
                  />
                </div>
                <textarea
                  value={activeCard.body}
                  onChange={(e) => updateActive({ body: e.target.value })}
                  rows={compact ? 5 : 7}
                  className="w-full bg-transparent outline-none text-[12px] leading-relaxed resize-none select-text"
                  aria-label="Card notes"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {vfsDialog && (
        <VfsFileDialog
          open
          mode={vfsDialog}
          era={era}
          isFa={isFa}
          initialDirId={VFS_IDS.documents}
          defaultFileName={fileName}
          filter="all"
          onCancel={() => setVfsDialog(null)}
          onConfirm={({ nodeId: chosenId, parentId, fileName: chosenName }) => {
            if (vfsDialog === 'open' && chosenId) {
              const raw = vfsReadFile(chosenId) ?? '';
              const parsed = parseCrd(raw);
              setCards(parsed);
              setActiveId(parsed[0]?.id ?? '');
              setNodeId(chosenId);
              setFileName(chosenName);
            } else if (vfsDialog === 'save') {
              const finalName = chosenName.toLowerCase().endsWith('.crd') ? chosenName : `${chosenName}.crd`;
              const json = JSON.stringify(cards, null, 2);
              if (chosenId) {
                vfsWriteFile(chosenId, json);
                setNodeId(chosenId);
              } else {
                const created = vfsCreateFile(parentId, finalName, json, 'text');
                if (created) setNodeId(created.id);
              }
              setFileName(finalName);
            }
            setVfsDialog(null);
          }}
        />
      )}
    </div>
  );
};

export const CardfileApp: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [open, setOpen] = useState(false);
  const [payload, setPayload] = useState<CardfileOpenPayload>({});
  const win = useWindowDragResize({
    open,
    defaultWidth: 560,
    defaultHeight: 440,
    minWidth: 340,
    minHeight: 280,
  });

  useEffect(() => {
    const onOpen = (e: Event) => {
      setPayload((e as CustomEvent<CardfileOpenPayload>).detail ?? {});
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(CARDFILE_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CARDFILE_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  if (!open) return null;

  return (
    <div
      data-testid="cardfile-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className="flex flex-col overflow-hidden border-2 border-black bg-[#C0C0C0] shadow-[5px_5px_0_rgba(0,0,0,0.45)]"
    >
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between text-xs font-bold text-white bg-[#000080] select-none cursor-move"
      >
        <span>{isFa ? 'کارت‌فایل رولودکس (Cardfile)' : 'Cardfile — Rolodex'}</span>
        <button type="button" onClick={() => setOpen(false)} className="px-1.5 bg-white text-black font-bold cursor-pointer">
          x
        </button>
      </div>
      <CardfileSurface initialNodeId={payload.nodeId} initialFileName={payload.fileName} />
      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} />}
    </div>
  );
};
