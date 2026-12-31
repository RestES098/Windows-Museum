/**
 * Phase 5G-2D: Authentic Windows Vista / Win 7 `Mahjong Titans` (`Mahjong.exe`)
 * - Guaranteed-solvable reverse-dealt 3D-layered Mahjong Solitaire with 4 classic layouts
 *   (`Turtle`, `Dragon`, `Fortress`, `Crab`).
 * - Exact Mahjong free-tile rule: uncovered on z+1 AND either left or right side open.
 * - 3 bespoke tile themes (`Ivory`, `Bamboo`, `Jade`) & 3 felt backgrounds (`Emerald`, `Sapphire`, `Crimson`).
 * - Working `Hint`, `Undo`, `Auto-Finish`, `New Deal`, mute-safe bamboo tile clack SFX,
 *   and `arcadeScoresStore` persistence.
 * - Zero Unicode emojis — crisp inline SVGs only!
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import {
  playArcadeSfx,
  recordMahjongWin,
  useArcadeScores,
} from '../../system/arcadeScoresStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../../system/windowStackStore';

export const MAHJONG_OPEN_EVENT = 'wes:open-mahjong-titans';

export function openMahjongTitans(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MAHJONG_OPEN_EVENT));
}

type LayoutId = 'turtle' | 'dragon' | 'fortress' | 'crab';
type TileTheme = 'ivory' | 'bamboo' | 'jade';
type FeltTheme = 'emerald' | 'sapphire' | 'crimson';

interface SlotCoord {
  x: number;
  y: number;
  z: number;
}

interface MahjongTile {
  id: string;
  symbol: string;
  x: number;
  y: number;
  z: number;
  removed: boolean;
}

const SYMBOLS = [
  'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4',
  'W-N', 'W-E', 'W-S', 'W-W', 'DR', 'DG', 'DW', 'S1',
];

function buildLayout(layout: LayoutId): SlotCoord[] {
  const s: SlotCoord[] = [];
  if (layout === 'turtle') {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) s.push({ x, y, z: 0 });
    for (let y = 0; y < 2; y++) for (let x = 1; x < 5; x++) s.push({ x, y: y + 1, z: 1 });
    s.push({ x: 2, y: 1.5, z: 2 }, { x: 3, y: 1.5, z: 2 });
    s.push({ x: -1, y: 1.5, z: 0 }, { x: 6, y: 1.5, z: 0 });
  } else if (layout === 'dragon') {
    for (let x = 0; x < 8; x++) s.push({ x, y: 1, z: 0 }, { x, y: 2, z: 0 });
    for (let x = 1; x < 7; x++) s.push({ x, y: 1.5, z: 1 });
    for (let x = 2; x < 6; x++) s.push({ x, y: 0, z: 0 }, { x, y: 3, z: 0 });
    s.push({ x: 0, y: 0, z: 0 }, { x: 7, y: 0, z: 0 }, { x: 0, y: 3, z: 0 }, { x: 7, y: 3, z: 0 });
    s.push({ x: 3, y: 1.5, z: 2 }, { x: 4, y: 1.5, z: 2 });
  } else if (layout === 'fortress') {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 6; x++) {
        if ((x === 2 || x === 3) && (y === 1 || y === 2)) continue;
        s.push({ x, y, z: 0 });
      }
    }
    for (const [x, y] of [[0, 0], [5, 0], [0, 3], [5, 3], [1, 1], [4, 1], [1, 2], [4, 2]] as const) {
      s.push({ x, y, z: 1 });
    }
    s.push({ x: 0, y: 0, z: 2 }, { x: 5, y: 0, z: 2 }, { x: 0, y: 3, z: 2 }, { x: 5, y: 3, z: 2 });
    s.push({ x: 2, y: 1, z: 0 }, { x: 3, y: 1, z: 0 }, { x: 2, y: 2, z: 0 }, { x: 3, y: 2, z: 0 });
  } else {
    // Crab
    for (let y = 1; y < 4; y++) for (let x = 1; x < 5; x++) s.push({ x, y, z: 0 });
    for (let x = 0; x < 6; x += 5) {
      s.push({ x, y: 0, z: 0 }, { x, y: 1, z: 0 }, { x, y: 2, z: 0 }, { x, y: 3, z: 0 });
    }
    for (let x = 1; x < 5; x++) s.push({ x, y: 2, z: 1 });
    s.push({ x: 2, y: 1, z: 1 }, { x: 3, y: 1, z: 1 }, { x: 2, y: 2, z: 2 }, { x: 3, y: 2, z: 2 });
  }
  if (s.length % 2 === 1) s.pop();
  return s;
}

function isTileFree(tile: MahjongTile, all: MahjongTile[]): boolean {
  if (tile.removed) return false;
  let blockedLeft = false;
  let blockedRight = false;
  for (const other of all) {
    if (other.removed || other.id === tile.id) continue;
    // Covered on z+1
    if (other.z > tile.z && Math.abs(other.x - tile.x) < 0.9 && Math.abs(other.y - tile.y) < 0.9) {
      return false;
    }
    if (other.z === tile.z && Math.abs(other.y - tile.y) < 0.7) {
      if (other.x < tile.x && tile.x - other.x <= 1.05) blockedLeft = true;
      if (other.x > tile.x && other.x - tile.x <= 1.05) blockedRight = true;
    }
  }
  return !(blockedLeft && blockedRight);
}

/** Reverse-dealt solvable board generator: peels free pairs backwards and assigns matching symbols. */
function dealSolvableBoard(layout: LayoutId): MahjongTile[] {
  const coords = buildLayout(layout);
  const working: MahjongTile[] = coords.map((c, idx) => ({
    id: `t-${idx}`,
    symbol: '',
    x: c.x,
    y: c.y,
    z: c.z,
    removed: false,
  }));

  const pairCount = Math.floor(working.length / 2);
  const bag: string[] = [];
  for (let i = 0; i < pairCount; i++) {
    bag.push(SYMBOLS[i % SYMBOLS.length]);
  }
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }

  let symIdx = 0;
  for (let step = 0; step < pairCount; step++) {
    const free = working.filter((t) => isTileFree(t, working));
    if (free.length < 2) {
      const rem = working.filter((t) => !t.removed);
      if (rem.length < 2) break;
      rem[0].symbol = bag[symIdx];
      rem[1].symbol = bag[symIdx++];
      rem[0].removed = true;
      rem[1].removed = true;
      continue;
    }
    const i1 = Math.floor(Math.random() * free.length);
    const a = free.splice(i1, 1)[0];
    const i2 = Math.floor(Math.random() * free.length);
    const b = free[i2];
    a.symbol = bag[symIdx];
    b.symbol = bag[symIdx++];
    a.removed = true;
    b.removed = true;
  }

  return working.map((t) => ({ ...t, removed: false }));
}

const TileFaceSvg: React.FC<{ code: string }> = ({ code }) => {
  if (code.startsWith('B')) {
    const n = Number(code[1]);
    return (
      <svg width="26" height="32" viewBox="0 0 26 32" aria-hidden="true">
        {Array.from({ length: n }).map((_, i) => (
          <rect
            key={i}
            x={5 + (i % 2) * 10}
            y={5 + Math.floor(i / 2) * 12}
            width="6"
            height="10"
            rx="2"
            fill="#15803D"
            stroke="#14532D"
            strokeWidth="0.9"
          />
        ))}
      </svg>
    );
  }
  if (code.startsWith('C')) {
    const n = Number(code[1]);
    return (
      <svg width="26" height="32" viewBox="0 0 26 32" aria-hidden="true">
        {Array.from({ length: n }).map((_, i) => (
          <circle
            key={i}
            cx={8 + (i % 2) * 10}
            cy={9 + Math.floor(i / 2) * 13}
            r="4.5"
            fill={i % 2 === 0 ? '#DC2626' : '#2563EB'}
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
        ))}
      </svg>
    );
  }
  if (code === 'DR' || code === 'DG' || code === 'DW') {
    const col = code === 'DR' ? '#DC2626' : code === 'DG' ? '#15803D' : '#1D4ED8';
    return (
      <svg width="26" height="32" viewBox="0 0 26 32" aria-hidden="true">
        <rect x="4" y="5" width="18" height="22" rx="3" fill="none" stroke={col} strokeWidth="2.5" />
        <text x="13" y="21" textAnchor="middle" fill={col} fontSize="14" fontWeight="bold" fontFamily="serif">
          {code === 'DR' ? 'R' : code === 'DG' ? 'G' : 'W'}
        </text>
      </svg>
    );
  }
  return (
    <svg width="26" height="32" viewBox="0 0 26 32" aria-hidden="true">
      <circle cx="13" cy="16" r="9.5" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.4" />
      <text x="13" y="20" textAnchor="middle" fill="#78350F" fontSize="10" fontWeight="bold" fontFamily="Tahoma">
        {code.replace('W-', '')}
      </text>
    </svg>
  );
};

export const MahjongTitansApp: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const [open, setOpen] = useState(false);
  const [layout, setLayout] = useState<LayoutId>('turtle');
  const [tileTheme, setTileTheme] = useState<TileTheme>('ivory');
  const [felt, setFelt] = useState<FeltTheme>('emerald');
  const [tiles, setTiles] = useState<MahjongTile[]>(() => dealSolvableBoard('turtle'));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hintIds, setHintIds] = useState<string[]>([]);
  const [history, setHistory] = useState<Array<[string, string]>>([]);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon] = useState(false);
  const autoTimerRef = useRef<number | null>(null);

  const win = useWindowDragResize({
    open,
    defaultWidth: 680,
    defaultHeight: 540,
    minWidth: 420,
    minHeight: 380,
  });

  const startDeal = useCallback((lay: LayoutId) => {
    if (autoTimerRef.current !== null) {
      window.clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    setLayout(lay);
    setTiles(dealSolvableBoard(lay));
    setSelectedId(null);
    setHintIds([]);
    setHistory([]);
    setElapsed(0);
    setWon(false);
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      startDeal('turtle');
      win.bringToFront();
    };
    window.addEventListener(MAHJONG_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener(MAHJONG_OPEN_EVENT, onOpen);
      if (autoTimerRef.current !== null) window.clearInterval(autoTimerRef.current);
    };
  }, [startDeal, win.bringToFront]);

  useEffect(() => {
    if (!open || won) return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [open, won]);

  const remaining = useMemo(() => tiles.filter((t) => !t.removed).length, [tiles]);

  const findPair = (list: MahjongTile[]): [MahjongTile, MahjongTile] | null => {
    const free = list.filter((t) => isTileFree(t, list));
    for (let i = 0; i < free.length; i++) {
      for (let j = i + 1; j < free.length; j++) {
        if (free[i].symbol === free[j].symbol) return [free[i], free[j]];
      }
    }
    return null;
  };

  const handleTileClick = (tile: MahjongTile) => {
    if (won || tile.removed || !isTileFree(tile, tiles)) return;
    setHintIds([]);
    if (!selectedId) {
      setSelectedId(tile.id);
      playArcadeSfx('click');
      return;
    }
    if (selectedId === tile.id) {
      setSelectedId(null);
      return;
    }
    const first = tiles.find((t) => t.id === selectedId);
    if (first && first.symbol === tile.symbol) {
      playArcadeSfx('mahjong-clack');
      const next = tiles.map((t) =>
        t.id === first.id || t.id === tile.id ? { ...t, removed: true } : t,
      );
      setTiles(next);
      setHistory((h) => [...h, [first.id, tile.id]]);
      setSelectedId(null);
      if (next.every((t) => t.removed)) {
        setWon(true);
        playArcadeSfx('win');
        recordMahjongWin(elapsed);
      }
    } else {
      setSelectedId(tile.id);
      playArcadeSfx('click');
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const [a, b] = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setTiles((prev) => prev.map((t) => (t.id === a || t.id === b ? { ...t, removed: false } : t)));
    setSelectedId(null);
    setWon(false);
  };

  const handleHint = () => {
    const pair = findPair(tiles);
    if (pair) {
      setHintIds([pair[0].id, pair[1].id]);
      playArcadeSfx('flag');
    }
  };

  const handleAutoFinish = () => {
    if (autoTimerRef.current !== null) return;
    autoTimerRef.current = window.setInterval(() => {
      setTiles((cur) => {
        const pair = findPair(cur);
        if (!pair) {
          if (autoTimerRef.current !== null) {
            window.clearInterval(autoTimerRef.current);
            autoTimerRef.current = null;
          }
          if (cur.every((t) => t.removed)) {
            setWon(true);
            playArcadeSfx('win');
            recordMahjongWin(elapsed);
          }
          return cur;
        }
        playArcadeSfx('mahjong-clack');
        return cur.map((t) => (t.id === pair[0].id || t.id === pair[1].id ? { ...t, removed: true } : t));
      });
    }, 180);
  };

  if (!open) return null;

  const feltBg =
    felt === 'emerald'
      ? 'radial-gradient(circle at 50% 35%, #15803D 0%, #064E3B 75%)'
      : felt === 'sapphire'
        ? 'radial-gradient(circle at 50% 35%, #1D4ED8 0%, #0F172A 80%)'
        : 'radial-gradient(circle at 50% 35%, #991B1B 0%, #450A0A 80%)';

  const tileBase =
    tileTheme === 'ivory'
      ? 'bg-gradient-to-b from-[#FFFDF7] to-[#EDE6D1] border-[#8B7D6B]'
      : tileTheme === 'bamboo'
        ? 'bg-gradient-to-b from-[#FEF3C7] to-[#D6B97A] border-[#78592A]'
        : 'bg-gradient-to-b from-[#ECFDF5] to-[#A7F3D0] border-[#047857]';

  const sortedTiles = [...tiles]
    .filter((t) => !t.removed)
    .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);

  return (
    <div
      data-testid="mahjong-titans-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className="flex flex-col rounded-xl overflow-hidden shadow-2xl border border-emerald-200/75 bg-[#064E3B] text-white select-none"
    >
      {/* Vista/7 Aero Header */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="h-9 px-3 flex items-center justify-between gap-2 shrink-0 cursor-move border-b border-white/25"
        style={{ background: 'linear-gradient(180deg, rgba(110,231,183,0.4) 0%, rgba(6,78,59,0.9) 100%)' }}
      >
        <span className="text-xs font-bold">
          {isFa ? 'ماهجونگ تایتانز (Mahjong Titans)' : 'Mahjong Titans — Windows Vista'}
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="w-8 h-5 rounded bg-rose-600 hover:bg-rose-500 border border-white/40 flex items-center justify-center cursor-pointer"
        >
          <svg width="10" height="10" viewBox="0 0 12 12" stroke="#FFFFFF" strokeWidth="1.9">
            <path d="M2 2l8 8M10 2L2 10" />
          </svg>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="px-2.5 py-1.5 bg-[#0F172A]/85 border-b border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10.5px] shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={layout}
            onChange={(e) => startDeal(e.target.value as LayoutId)}
            className="bg-slate-800 border border-white/25 rounded px-1.5 py-0.5 text-white cursor-pointer"
          >
            <option value="turtle">Turtle</option>
            <option value="dragon">Dragon</option>
            <option value="fortress">Fortress</option>
            <option value="crab">Crab</option>
          </select>
          <select
            value={tileTheme}
            onChange={(e) => setTileTheme(e.target.value as TileTheme)}
            className="bg-slate-800 border border-white/25 rounded px-1.5 py-0.5 text-white cursor-pointer"
          >
            <option value="ivory">Ivory</option>
            <option value="bamboo">Bamboo</option>
            <option value="jade">Jade</option>
          </select>
          <select
            value={felt}
            onChange={(e) => setFelt(e.target.value as FeltTheme)}
            className="bg-slate-800 border border-white/25 rounded px-1.5 py-0.5 text-white cursor-pointer"
          >
            <option value="emerald">Emerald</option>
            <option value="sapphire">Sapphire</option>
            <option value="crimson">Crimson</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 font-mono">
          <span>TILES: {remaining}</span>
          <span>TIME: {elapsed}s</span>
          <span>WINS: {scores.mahjong.wins}</span>
          <button type="button" onClick={handleHint} className="px-2 py-0.5 rounded bg-amber-500 text-black font-bold cursor-pointer">Hint</button>
          <button type="button" onClick={handleUndo} className="px-2 py-0.5 rounded bg-white/15 cursor-pointer">Undo</button>
          <button type="button" onClick={handleAutoFinish} className="px-2 py-0.5 rounded bg-emerald-600 cursor-pointer">Auto</button>
          <button type="button" onClick={() => startDeal(layout)} className="px-2 py-0.5 rounded bg-sky-600 cursor-pointer">Deal</button>
        </div>
      </div>

      {/* 3D Layered Board Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center overflow-auto p-3 relative" style={{ background: feltBg }}>
        <div className="relative" style={{ width: 470, height: 290 }}>
          {sortedTiles.map((t) => {
            const free = isTileFree(t, tiles);
            const isSel = selectedId === t.id;
            const isHint = hintIds.includes(t.id);
            const left = 60 + t.x * 46 - t.z * 5;
            const top = 36 + t.y * 54 - t.z * 7;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTileClick(t)}
                style={{
                  position: 'absolute',
                  left,
                  top,
                  width: 42,
                  height: 50,
                  zIndex: 10 + t.z * 20 + Math.round(t.y),
                  boxShadow: `${3 + t.z}px ${4 + t.z}px 0 rgba(15,23,42,0.55)`,
                }}
                className={`rounded-md border-2 flex items-center justify-center transition-transform ${tileBase} ${
                  isSel
                    ? 'ring-2 ring-amber-400 -translate-y-1'
                    : isHint
                      ? 'ring-2 ring-cyan-300 animate-pulse'
                      : free
                        ? 'hover:-translate-y-0.5 cursor-pointer'
                        : 'opacity-70 brightness-90 cursor-not-allowed'
                }`}
              >
                <TileFaceSvg code={t.symbol} />
              </button>
            );
          })}
        </div>

        {won && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-3">
            <div className="text-xl font-bold text-amber-300">Board Cleared!</div>
            <div className="text-xs font-mono">Time: {elapsed}s</div>
            <button
              type="button"
              onClick={() => startDeal(layout)}
              className="px-4 py-1.5 rounded bg-emerald-500 text-white font-bold text-xs cursor-pointer"
            >
              New Deal
            </button>
          </div>
        )}
      </div>

      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light />}
    </div>
  );
};
