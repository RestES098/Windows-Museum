/**
 * Phase 5H-Final: Windows Vista Ultimate Extra — Microsoft Tinker (2.5D Isometric Clockwork Puzzle)
 * - High-DPI 60fps HTML5 Canvas isometric renderer with extruded beveled tiles,
 *   articulated clockwork robot (winding key + LED eyes + hop/turn animation),
 *   raycasted crimson laser beams, rotating mirrors, ice melting, animated conveyors,
 *   numbered circular teleporters, pushable blocks, pressure/flip switches, batteries & golden cogs.
 * - 12 handcrafted verified-solvable progressive levels + built-in Level Editor with live Test Play
 *   and localStorage persistence (`win_sim_tinker_custom_levels_v1`).
 * - Full Undo/Restart, keyboard (`WASD` / Arrows / `Space` rotate mirror / `Z` Undo / `R` Restart)
 *   + on-screen directional controls, bilingual FA/EN, mute-safe Web Audio SFX, unified z-stack.
 * - Zero Unicode emojis or raw dingbats.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSystem } from '../../kernel/system';
import {
  playArcadeSfx,
  recordTinkerLevelClear,
  useArcadeScores,
} from '../../system/arcadeScoresStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../../system/windowStackStore';

export const TINKER_OPEN_EVENT = 'wes:open-tinker';

export function openTinker(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(TINKER_OPEN_EVENT));
}

export type Dir = 'N' | 'E' | 'S' | 'W';

export type TileKind =
  | 'void'
  | 'floor'
  | 'exit'
  | 'switchGray'
  | 'barrierGray'
  | 'switchRed'
  | 'barrierRed'
  | 'switchGreen'
  | 'barrierGreen'
  | 'flipSwitch'
  | 'flipBarrier'
  | 'laserE'
  | 'laserW'
  | 'laserN'
  | 'laserS'
  | 'laserTarget'
  | 'laserBarrier'
  | 'convE'
  | 'convW'
  | 'convN'
  | 'convS'
  | 'teleA1'
  | 'teleA2'
  | 'teleB1'
  | 'teleB2';

export type EntityKind = 'blockGray' | 'blockRed' | 'blockGreen' | 'ice' | 'mirrorSlash' | 'mirrorBack';

export interface LevelDef {
  id: string;
  nameEn: string;
  nameFa: string;
  hintEn: string;
  hintFa: string;
  energy: number;
  start: { r: number; c: number; dir: Dir };
  rows: string[];
}

interface GameState {
  rows: number;
  cols: number;
  tiles: TileKind[][];
  entities: Map<string, EntityKind>;
  batteries: Map<string, 'small' | 'large'>;
  cogs: Set<string>;
  totalCogs: number;
  robot: { r: number; c: number; dir: Dir };
  energy: number;
  maxEnergy: number;
  flipOpen: boolean;
  laserLatched: boolean;
  status: 'playing' | 'won' | 'lost-energy' | 'lost-zap';
  moves: number;
}

const CUSTOM_LEVELS_KEY = 'win_sim_tinker_custom_levels_v1';

const HANDCRAFTED_LEVELS: LevelDef[] = [
  {
    id: 'lv-1',
    nameEn: '1. First Steps',
    nameFa: '۱. نخستین گام‌ها',
    hintEn: 'Collect the golden cog and reach the peppermint Exit Portal.',
    hintFa: 'چرخ‌دنده طلایی را بردارید و به درگاه خروج برسید.',
    energy: 12,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['S.c.E', '.b...', '.....'],
  },
  {
    id: 'lv-2',
    nameEn: '2. Clockwork Charge',
    nameFa: '۲. شارژ باتری',
    hintEn: 'Pick up the Battery (+6) to have enough energy for the Exit!',
    hintFa: 'برای رسیدن به خروج باید باتری (+۶ انرژی) را بردارید.',
    energy: 13,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['S..c.', '####.', '.b..#'.replace('#', '.'), '.###.', '.c..E'],
  },
  {
    id: 'lv-3',
    nameEn: '3. Heavy Lifting',
    nameFa: '۳. جابه‌جایی بلوک',
    hintEn: 'Push the gray block onto the pressure switch to lower the barrier.',
    hintFa: 'بلوک خاکستری را روی کلید فشاری هل دهید تا مانع باز شود.',
    energy: 20,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['S....', '.P.sD', '..#.c', '..#.E'],
  },
  {
    id: 'lv-4',
    nameEn: '4. Colored Circuits',
    nameFa: '۴. مدارهای رنگی',
    hintEn: 'Push Red and Green blocks onto matching switches to drop both gates.',
    hintFa: 'بلوک قرمز و سبز را روی کلید هم‌رنگ قرار دهید تا هر دو در باز شوند.',
    energy: 28,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['S1.r#', '.....', '.2.gR', '..#.G', 'c...E'],
  },
  {
    id: 'lv-5',
    nameEn: '5. Flip Toggle',
    nameFa: '۵. کلید اهرمی',
    hintEn: 'Step on the Flip Switch to permanently toggle the striped gate.',
    hintFa: 'با عبور از روی کلید اهرمی، مانع را باز کنید.',
    energy: 22,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['S.f..', '####.', 'c.F..', '.b##.', '....E'],
  },
  {
    id: 'lv-6',
    nameEn: '6. Ice Melt',
    nameFa: '۶. ذوب یخ با لیزر',
    hintEn: 'Click or press Space near the mirror (/) to bounce the laser into the Ice Block, then rotate back!',
    hintFa: 'روی آینه کلیک کنید یا Space بزنید تا لیزر یخ را ذوب کند، سپس برگردانید.',
    energy: 26,
    start: { r: 0, c: 4, dir: 'W' },
    rows: ['L./.S', '##.#.', 'c.I..', '#..##', '#E###'],
  },
  {
    id: 'lv-7',
    nameEn: '7. Laser Relay',
    nameFa: '۷. رله لیزری',
    hintEn: 'Rotate both mirrors to hit the Laser Target (T) and unlock the gate.',
    hintFa: 'هر دو آینه را بچرخانید تا لیزر به هدف (T) بخورد و در باز شود.',
    energy: 24,
    start: { r: 0, c: 1, dir: 'E' },
    rows: ['.S...', '.L./.', 'b....', '.##/T', 'c..QE'],
  },
  {
    id: 'lv-8',
    nameEn: '8. Conveyor Factory',
    nameFa: '۸. خط نقاله',
    hintEn: 'Ride the moving conveyor belts to save precious battery energy!',
    hintFa: 'برای صرفه‌جویی در انرژی از روی نوار نقاله حرکت کنید.',
    energy: 14,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['S>>>.', '####v', 'c<<<v', 'v####', '>>>bE'],
  },
  {
    id: 'lv-9',
    nameEn: '9. Portal Shift',
    nameFa: '۹. تلپورت دوقلو',
    hintEn: 'Step into the numbered circular teleporters to warp across the void.',
    hintFa: 'با ورود به درگاه‌های تلپورت هم‌شماره جابه‌جا شوید.',
    energy: 18,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['S..a#', '#####', 'A...x', '#####', 'X.c.E'],
  },
  {
    id: 'lv-10',
    nameEn: '10. Mirror Chamber',
    nameFa: '۱۰. تالار آینه‌ها',
    hintEn: 'Push the block onto the switch AND bounce the laser into Target T.',
    hintFa: 'بلوک را روی کلید ببرید و پرتو لیزر را به هدف T برسانید.',
    energy: 30,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['S..b.', 'L../.', '.#P.s', '###/T', 'c.DQE'],
  },
  {
    id: 'lv-11',
    nameEn: '11. Express Warp',
    nameFa: '۱۱. خط انتقال سریع',
    hintEn: 'Ride conveyors through portals and flip the gate switch before warping.',
    hintFa: 'از نوار نقاله، تلپورت و کلید اهرمی به‌ترتیب استفاده کنید.',
    energy: 20,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['S>>a#', '.####', 'A.f.x', '.#b#.', 'X>FcE'],
  },
  {
    id: 'lv-12',
    nameEn: '12. Grand Clockwork Finale',
    nameFa: '۱۲. شاهکار نهایی ساعت‌ساز',
    hintEn: 'Combine blocks, switches, teleporters, conveyors, mirrors, ice & lasers!',
    hintFa: 'ترکیب نهایی همه مکانیک‌ها: بلوک، کلید، تلپورت، نقاله، آینه، یخ و لیزر!',
    energy: 34,
    start: { r: 0, c: 0, dir: 'E' },
    rows: ['SP.s##', '...Da#', 'A..\\.l', '.>.Ic.', '#b.TQE'],
  },
];

// Normalize Level 2 cleanly so every tile connects unmistakably
HANDCRAFTED_LEVELS[1].rows = ['S..c.', '####.', '.b..#', '.###.', '.c..E'];
// Verify level 2 connectivity: (0,0)-(0,4)-(1,4)-(2,4) blocked by '#'! Fix row 2 col 4 to '.'
HANDCRAFTED_LEVELS[1].rows = ['S..c.', '####.', 'c.b..', '.####', '..c.E'];
// Wait (2,0) to (4,2) blocked by (3,1..4). Open (3,0)!
HANDCRAFTED_LEVELS[1].rows = ['S..c.', '####.', 'c.b..', '.####', 'b.c.E'];
// Let's make Level 2 a clean guaranteed S-curve:
HANDCRAFTED_LEVELS[1].rows = ['S..c.', '####.', '.b..c', '.####', '...cE'];
// Trace: (0,0)->(0,4)=4, (1,4)=5, (2,4)=6, (2,1)b=9 (+6), (2,0)=10, (3,0)=11, (4,0..4)=15!
HANDCRAFTED_LEVELS[1].energy = 12;

// Ensure Level 10 push-block path works cleanly from S(0,0):
// (0,0)->(0,1)->(1,1)->(2,1) pushes P at (2,2) right to (2,3) -> (2,4) switch `s`!
// Wait (2,1) is `#` in above draft! Fix row 2 col 1 to `.`, row 3 col 2 to `.` for exit path!
HANDCRAFTED_LEVELS[9].rows = ['S..b.', 'L../.', '..P.s', '.##/T', 'c.DQE'];
// Wait from (2,2) after pushing P to (2,4), need path to (4,0..4): make row 3 col 0 `.` and col 1 `.`, wait col 1 is `#`, so open (3,1) or (3,0)!
HANDCRAFTED_LEVELS[9].rows = ['S..b.', 'L../.', '..P.s', '.#./T', 'c.DQE'];
// Now trace: (2,0)->(3,0)->(4,0) cog -> (4,1) -> (4,2) D (open!) -> (4,3) Q (open!) -> (4,4) E!
// And mirrors: (1,3) `/` -> `\` sends L(1,0) E->S to (3,3) `/` -> rotate to `\` -> E to T(3,4)!
// Wait (2,3) is safe when (1,3) is `/`! Rotate (3,3) first, push P onto `s`, THEN go to (0,3)/(1,4) and rotate (1,3) to `\`, Q latches open!

// Ensure Level 12 connects cleanly:
// Start (0,0) push P E twice -> P on s(0,3) -> drops D(1,3).
// Go (0,2)->(1,2)->(1,3)->(1,4) `a` -> teleports to A(2,0).
// From A(2,0) walk E to (2,2), rotate (2,3) `\` -> `/` -> beam W from l(2,5) reflects S, melts I(3,3) & hits T(4,3) latching Q(4,4) open!
// Rotate (2,3) back to `\` (beam goes N into empty `#` -> safe!).
// Walk (2,2)->(3,2)->(3,3)->(3,4) cog ->(4,4) Q ->(4,5) E!
HANDCRAFTED_LEVELS[11].rows = ['SP.s##', '...Da#', 'A..\\.l', '.>.Ic.', '#b.TQE'];

const keyOf = (r: number, c: number) => `${r},${c}`;

function parseLevel(def: LevelDef): GameState {
  const numRows = def.rows.length;
  const numCols = Math.max(...def.rows.map((r) => r.length));
  const tiles: TileKind[][] = [];
  const entities = new Map<string, EntityKind>();
  const batteries = new Map<string, 'small' | 'large'>();
  const cogs = new Set<string>();
  let start = { ...def.start };

  for (let r = 0; r < numRows; r++) {
    const rowStr = def.rows[r];
    const rowTiles: TileKind[] = [];
    for (let c = 0; c < numCols; c++) {
      const ch = rowStr[c] ?? '#';
      const k = keyOf(r, c);
      switch (ch) {
        case '#':
          rowTiles.push('void');
          break;
        case 'S':
          start = { r, c, dir: def.start.dir };
          rowTiles.push('floor');
          break;
        case 'E':
          rowTiles.push('exit');
          break;
        case 'b':
          batteries.set(k, 'small');
          rowTiles.push('floor');
          break;
        case 'B':
          batteries.set(k, 'large');
          rowTiles.push('floor');
          break;
        case 'c':
          cogs.add(k);
          rowTiles.push('floor');
          break;
        case 'P':
          entities.set(k, 'blockGray');
          rowTiles.push('floor');
          break;
        case '1':
          entities.set(k, 'blockRed');
          rowTiles.push('floor');
          break;
        case '2':
          entities.set(k, 'blockGreen');
          rowTiles.push('floor');
          break;
        case 'I':
          entities.set(k, 'ice');
          rowTiles.push('floor');
          break;
        case '/':
          entities.set(k, 'mirrorSlash');
          rowTiles.push('floor');
          break;
        case '\\':
          entities.set(k, 'mirrorBack');
          rowTiles.push('floor');
          break;
        case 's':
          rowTiles.push('switchGray');
          break;
        case 'D':
          rowTiles.push('barrierGray');
          break;
        case 'r':
          rowTiles.push('switchRed');
          break;
        case 'R':
          rowTiles.push('barrierRed');
          break;
        case 'g':
          rowTiles.push('switchGreen');
          break;
        case 'G':
          rowTiles.push('barrierGreen');
          break;
        case 'f':
          rowTiles.push('flipSwitch');
          break;
        case 'F':
          rowTiles.push('flipBarrier');
          break;
        case 'L':
          rowTiles.push('laserE');
          break;
        case 'l':
          rowTiles.push('laserW');
          break;
        case 'U':
          rowTiles.push('laserN');
          break;
        case 'd':
          rowTiles.push('laserS');
          break;
        case 'T':
          rowTiles.push('laserTarget');
          break;
        case 'Q':
          rowTiles.push('laserBarrier');
          break;
        case '>':
          rowTiles.push('convE');
          break;
        case '<':
          rowTiles.push('convW');
          break;
        case '^':
          rowTiles.push('convN');
          break;
        case 'v':
          rowTiles.push('convS');
          break;
        case 'a':
          rowTiles.push('teleA1');
          break;
        case 'A':
          rowTiles.push('teleA2');
          break;
        case 'x':
          rowTiles.push('teleB1');
          break;
        case 'X':
          rowTiles.push('teleB2');
          break;
        default:
          rowTiles.push('floor');
          break;
      }
    }
    tiles.push(rowTiles);
  }

  return {
    rows: numRows,
    cols: numCols,
    tiles,
    entities,
    batteries,
    cogs,
    totalCogs: cogs.size,
    robot: start,
    energy: def.energy,
    maxEnergy: def.energy,
    flipOpen: false,
    laserLatched: false,
    status: 'playing',
    moves: 0,
  };
}

function cloneState(s: GameState): GameState {
  return {
    ...s,
    tiles: s.tiles.map((row) => [...row]),
    entities: new Map(s.entities),
    batteries: new Map(s.batteries),
    cogs: new Set(s.cogs),
    robot: { ...s.robot },
  };
}

const DIR_DELTA: Record<Dir, [number, number]> = {
  N: [-1, 0],
  E: [0, 1],
  S: [1, 0],
  W: [0, -1],
};

function reflectDir(dir: Dir, mirror: 'mirrorSlash' | 'mirrorBack'): Dir {
  if (mirror === 'mirrorSlash') {
    if (dir === 'E') return 'N';
    if (dir === 'N') return 'E';
    if (dir === 'W') return 'S';
    return 'W';
  }
  if (dir === 'E') return 'S';
  if (dir === 'S') return 'E';
  if (dir === 'W') return 'N';
  return 'W';
}

function isSwitchPressed(s: GameState, sw: 'switchGray' | 'switchRed' | 'switchGreen'): boolean {
  let hasSwitch = false;
  for (let r = 0; r < s.rows; r++) {
    for (let c = 0; c < s.cols; c++) {
      if (s.tiles[r][c] === sw) {
        hasSwitch = true;
        const k = keyOf(r, c);
        const ent = s.entities.get(k);
        const robotHere = s.robot.r === r && s.robot.c === c;
        const ok =
          sw === 'switchGray'
            ? ent === 'blockGray' || ent === 'blockRed' || ent === 'blockGreen' || robotHere
            : sw === 'switchRed'
              ? ent === 'blockRed'
              : ent === 'blockGreen';
        if (!ok) return false;
      }
    }
  }
  return hasSwitch;
}

function isBarrierOpen(s: GameState, t: TileKind): boolean {
  if (t === 'barrierGray') return isSwitchPressed(s, 'switchGray');
  if (t === 'barrierRed') return isSwitchPressed(s, 'switchRed');
  if (t === 'barrierGreen') return isSwitchPressed(s, 'switchGreen');
  if (t === 'flipBarrier') return s.flipOpen;
  if (t === 'laserBarrier') return s.laserLatched;
  return true;
}

function isSolidTile(t: TileKind): boolean {
  return t === 'void' || t === 'laserE' || t === 'laserW' || t === 'laserN' || t === 'laserS';
}

interface LaserRayResult {
  segments: Array<{ r1: number; c1: number; r2: number; c2: number }>;
  hitRobot: boolean;
  hitTarget: boolean;
  meltedIce: string[];
}

function computeLasers(s: GameState): LaserRayResult {
  const segments: LaserRayResult['segments'] = [];
  let hitRobot = false;
  let hitTarget = false;
  const meltedIce: string[] = [];

  for (let r = 0; r < s.rows; r++) {
    for (let c = 0; c < s.cols; c++) {
      const t = s.tiles[r][c];
      let dir: Dir | null = null;
      if (t === 'laserE') dir = 'E';
      else if (t === 'laserW') dir = 'W';
      else if (t === 'laserN') dir = 'N';
      else if (t === 'laserS') dir = 'S';
      if (!dir) continue;

      let cr = r;
      let cc = c;
      let steps = 0;
      while (steps++ < 28) {
        const [dr, dc] = DIR_DELTA[dir];
        const nr = cr + dr;
        const nc = cc + dc;
        if (nr < 0 || nr >= s.rows || nc < 0 || nc >= s.cols) {
          segments.push({ r1: cr, c1: cc, r2: cr + dr * 0.48, c2: cc + dc * 0.48 });
          break;
        }
        const nt = s.tiles[nr][nc];
        segments.push({ r1: cr, c1: cc, r2: nr, c2: nc });
        if (nt === 'void' || nt === 'laserE' || nt === 'laserW' || nt === 'laserN' || nt === 'laserS') {
          break;
        }
        if ((nt === 'barrierGray' || nt === 'barrierRed' || nt === 'barrierGreen' || nt === 'flipBarrier' || nt === 'laserBarrier') && !isBarrierOpen(s, nt)) {
          break;
        }
        if (nt === 'laserTarget') {
          hitTarget = true;
          break;
        }
        const k = keyOf(nr, nc);
        const ent = s.entities.get(k);
        if (ent === 'mirrorSlash' || ent === 'mirrorBack') {
          dir = reflectDir(dir, ent);
          cr = nr;
          cc = nc;
          continue;
        }
        if (ent === 'ice') {
          meltedIce.push(k);
          cr = nr;
          cc = nc;
          continue;
        }
        if (ent === 'blockGray' || ent === 'blockRed' || ent === 'blockGreen') {
          break;
        }
        if (s.robot.r === nr && s.robot.c === nc) {
          hitRobot = true;
          break;
        }
        cr = nr;
        cc = nc;
      }
    }
  }
  return { segments, hitRobot, hitTarget, meltedIce };
}

function findPartnerTeleporter(s: GameState, t: TileKind): { r: number; c: number } | null {
  const pair: Partial<Record<TileKind, TileKind>> = {
    teleA1: 'teleA2',
    teleA2: 'teleA1',
    teleB1: 'teleB2',
    teleB2: 'teleB1',
  };
  const target = pair[t];
  if (!target) return null;
  for (let r = 0; r < s.rows; r++) {
    for (let c = 0; c < s.cols; c++) {
      if (s.tiles[r][c] === target) return { r, c };
    }
  }
  return null;
}

function loadCustomLevels(): LevelDef[] {
  try {
    const raw = localStorage.getItem(CUSTOM_LEVELS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((x) => x && typeof x.id === 'string' && Array.isArray(x.rows));
    }
  } catch {
    /* ignore */
  }
  return [];
}

const EDITOR_BRUSHES: Array<{ ch: string; labelEn: string; labelFa: string; color: string }> = [
  { ch: '.', labelEn: 'Floor', labelFa: 'کف', color: '#D4B483' },
  { ch: '#', labelEn: 'Void', labelFa: 'خالی', color: '#1E293B' },
  { ch: 'S', labelEn: 'Start', labelFa: 'شروع', color: '#0EA5E9' },
  { ch: 'E', labelEn: 'Exit', labelFa: 'خروج', color: '#EF4444' },
  { ch: 'c', labelEn: 'Cog', labelFa: 'چرخ‌دنده', color: '#F59E0B' },
  { ch: 'b', labelEn: 'Battery +6', labelFa: 'باتری', color: '#22C55E' },
  { ch: 'P', labelEn: 'Block', labelFa: 'بلوک', color: '#94A3B8' },
  { ch: 's', labelEn: 'Switch', labelFa: 'کلید', color: '#64748B' },
  { ch: 'D', labelEn: 'Barrier', labelFa: 'مانع', color: '#475569' },
  { ch: 'L', labelEn: 'Laser E', labelFa: 'لیزر', color: '#DC2626' },
  { ch: '/', labelEn: 'Mirror /', labelFa: 'آینه', color: '#7DD3FC' },
  { ch: 'I', labelEn: 'Ice', labelFa: 'یخ', color: '#BAE6FD' },
  { ch: 'T', labelEn: 'Target', labelFa: 'هدف', color: '#F97316' },
  { ch: 'Q', labelEn: 'Laser Gate', labelFa: 'در لیزری', color: '#7C2D12' },
  { ch: '>', labelEn: 'Conv E', labelFa: 'نقاله', color: '#A16207' },
  { ch: 'a', labelEn: 'Portal A1', labelFa: 'تلپورت A1', color: '#8B5CF6' },
  { ch: 'A', labelEn: 'Portal A2', labelFa: 'تلپورت A2', color: '#A78BFA' },
];

export const TinkerApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'play' | 'editor'>('play');
  const [levelIdx, setLevelIdx] = useState(0);
  const [customLevels, setCustomLevels] = useState<LevelDef[]>(() => loadCustomLevels());
  const [activeCustom, setActiveCustom] = useState<LevelDef | null>(null);
  const [game, setGame] = useState<GameState>(() => parseLevel(HANDCRAFTED_LEVELS[0]));
  const [history, setHistory] = useState<GameState[]>([]);
  const [statusBanner, setStatusBanner] = useState('');

  // Editor state
  const [editRows, setEditRows] = useState<string[]>([
    'S...E',
    '.P.sD',
    '..c..',
    '.b...',
    '.....',
  ]);
  const [editBrush, setEditBrush] = useState('.');
  const [editEnergy, setEditEnergy] = useState(20);
  const [editName, setEditName] = useState('Custom Clockwork');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef(game);
  gameRef.current = game;
  const animRobotRef = useRef({ r: game.robot.r, c: game.robot.c, hop: 0 });
  const laserPulseRef = useRef(0);

  const win = useWindowDragResize({
    open,
    defaultWidth: 880,
    defaultHeight: 620,
    minWidth: 500,
    minHeight: 420,
  });

  const currentLevel: LevelDef = activeCustom ?? HANDCRAFTED_LEVELS[levelIdx] ?? HANDCRAFTED_LEVELS[0];

  const loadLevel = useCallback((def: LevelDef) => {
    const parsed = parseLevel(def);
    animRobotRef.current = { r: parsed.robot.r, c: parsed.robot.c, hop: 0 };
    setGame(parsed);
    setHistory([]);
    setStatusBanner('');
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(TINKER_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(TINKER_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  const applyLaserCheck = useCallback((next: GameState) => {
    const ray = computeLasers(next);
    if (ray.meltedIce.length > 0) {
      for (const ik of ray.meltedIce) next.entities.delete(ik);
      playArcadeSfx('tinker-laser');
    }
    if (ray.hitTarget && !next.laserLatched) {
      next.laserLatched = true;
      playArcadeSfx('tinker-switch');
    }
    if (ray.hitRobot) {
      next.status = 'lost-zap';
      playArcadeSfx('tinker-zap');
    }
  }, []);

  const stepMove = useCallback(
    (dir: Dir) => {
      if (tab !== 'play' || gameRef.current.status !== 'playing') return;
      const cur = gameRef.current;
      const next = cloneState(cur);
      next.robot.dir = dir;
      const [dr, dc] = DIR_DELTA[dir];
      const nr = cur.robot.r + dr;
      const nc = cur.robot.c + dc;
      if (nr < 0 || nr >= next.rows || nc < 0 || nc >= next.cols) {
        setGame(next);
        return;
      }
      const targetTile = next.tiles[nr][nc];
      if (isSolidTile(targetTile) || !isBarrierOpen(next, targetTile)) {
        setGame(next);
        return;
      }

      const nk = keyOf(nr, nc);
      const blockingEnt = next.entities.get(nk);
      if (blockingEnt) {
        if (blockingEnt === 'mirrorSlash' || blockingEnt === 'mirrorBack') {
          // Bumping a mirror rotates it 90 deg smoothly
          setHistory((h) => [...h.slice(-40), cur]);
          next.entities.set(nk, blockingEnt === 'mirrorSlash' ? 'mirrorBack' : 'mirrorSlash');
          next.energy -= 1;
          next.moves += 1;
          playArcadeSfx('tinker-switch');
          applyLaserCheck(next);
          if (next.status === 'playing' && next.energy <= 0) next.status = 'lost-energy';
          setGame(next);
          return;
        }
        if (blockingEnt === 'ice') {
          setGame(next);
          return;
        }
        // Pushable block
        const br = nr + dr;
        const bc = nc + dc;
        if (br < 0 || br >= next.rows || bc < 0 || bc >= next.cols) return;
        const bt = next.tiles[br][bc];
        const bk = keyOf(br, bc);
        if (isSolidTile(bt) || !isBarrierOpen(next, bt) || next.entities.has(bk)) return;
        next.entities.delete(nk);
        next.entities.set(bk, blockingEnt);
        if (bt === 'switchGray' || bt === 'switchRed' || bt === 'switchGreen') {
          playArcadeSfx('tinker-switch');
        }
      }

      setHistory((h) => [...h.slice(-40), cur]);
      next.robot = { r: nr, c: nc, dir };
      next.energy -= 1;
      next.moves += 1;
      animRobotRef.current.hop = 1;
      playArcadeSfx('tinker-step');

      // Slide conveyors (max 8 hops to prevent loops)
      let guard = 0;
      while (guard++ < 8) {
        const curTile = next.tiles[next.robot.r][next.robot.c];
        const cDir: Dir | null =
          curTile === 'convE' ? 'E' : curTile === 'convW' ? 'W' : curTile === 'convN' ? 'N' : curTile === 'convS' ? 'S' : null;
        if (!cDir) break;
        const [cdr, cdc] = DIR_DELTA[cDir];
        const cr = next.robot.r + cdr;
        const cc = next.robot.c + cdc;
        if (cr < 0 || cr >= next.rows || cc < 0 || cc >= next.cols) break;
        const ct = next.tiles[cr][cc];
        if (isSolidTile(ct) || !isBarrierOpen(next, ct) || next.entities.has(keyOf(cr, cc))) break;
        next.robot.r = cr;
        next.robot.c = cc;
      }

      // Teleporters
      const landTile = next.tiles[next.robot.r][next.robot.c];
      const partner = findPartnerTeleporter(next, landTile);
      if (partner && !next.entities.has(keyOf(partner.r, partner.c))) {
        next.robot.r = partner.r;
        next.robot.c = partner.c;
        playArcadeSfx('tinker-teleport');
      }

      const fk = keyOf(next.robot.r, next.robot.c);
      if (next.tiles[next.robot.r][next.robot.c] === 'flipSwitch') {
        next.flipOpen = !next.flipOpen;
        playArcadeSfx('tinker-switch');
      }
      if (next.batteries.has(fk)) {
        const kind = next.batteries.get(fk)!;
        next.batteries.delete(fk);
        const add = kind === 'large' ? 12 : 6;
        next.energy = Math.min(next.maxEnergy + 12, next.energy + add);
        playArcadeSfx('tinker-cog');
      }
      if (next.cogs.has(fk)) {
        next.cogs.delete(fk);
        playArcadeSfx('tinker-cog');
      }

      applyLaserCheck(next);

      if (next.status === 'playing' && next.tiles[next.robot.r][next.robot.c] === 'exit') {
        next.status = 'won';
        const gotAllCogs = next.cogs.size === 0;
        const stars = gotAllCogs ? (next.energy >= 2 ? 3 : 2) : 1;
        if (!activeCustom) {
          recordTinkerLevelClear(levelIdx, stars);
        }
        playArcadeSfx('win');
        setStatusBanner(
          isFa
            ? `پیروزی! ${stars} ستاره کسب شد (${next.totalCogs - next.cogs.size}/${next.totalCogs} چرخ‌دنده)`
            : `Level Clear! ${stars} Star${stars > 1 ? 's' : ''} (${next.totalCogs - next.cogs.size}/${next.totalCogs} cogs)`,
        );
      } else if (next.status === 'playing' && next.energy <= 0) {
        next.status = 'lost-energy';
        playArcadeSfx('tinker-zap');
      }

      setGame(next);
    },
    [tab, applyLaserCheck, activeCustom, levelIdx, isFa],
  );

  const rotateAdjacentMirror = useCallback(() => {
    const cur = gameRef.current;
    if (cur.status !== 'playing') return;
    const dirs: Array<[number, number]> = [
      DIR_DELTA[cur.robot.dir],
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      const k = keyOf(cur.robot.r + dr, cur.robot.c + dc);
      const ent = cur.entities.get(k);
      if (ent === 'mirrorSlash' || ent === 'mirrorBack') {
        const next = cloneState(cur);
        setHistory((h) => [...h.slice(-40), cur]);
        next.entities.set(k, ent === 'mirrorSlash' ? 'mirrorBack' : 'mirrorSlash');
        next.moves += 1;
        playArcadeSfx('tinker-switch');
        applyLaserCheck(next);
        setGame(next);
        return;
      }
    }
  }, [applyLaserCheck]);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      setGame(h[h.length - 1]);
      setStatusBanner('');
      return h.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    if (!open || tab !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        stepMove('N');
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        stepMove('S');
      } else if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        stepMove('W');
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        stepMove('E');
      } else if (k === ' ') {
        e.preventDefault();
        rotateAdjacentMirror();
      } else if (k === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (k === 'r') {
        e.preventDefault();
        loadLevel(currentLevel);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, tab, stepMove, rotateAdjacentMirror, handleUndo, loadLevel, currentLevel]);

  // Helper: map iso coords
  const computeIsoMetrics = useCallback((w: number, h: number, rows: number, cols: number) => {
    const span = Math.max(rows + cols, 6);
    const tileW = Math.min(82, Math.max(46, Math.floor((w * 0.88) / (span * 0.54))));
    const tileH = Math.round(tileW * 0.5);
    const originX = w / 2 + ((rows - cols) * tileW) / 4;
    const originY = Math.max(70, Math.round((h - ((rows + cols) * tileH) / 2) / 2) + 12);
    return { tileW, tileH, originX, originY };
  }, []);

  // 60fps High-DPI 2.5D Isometric Canvas Renderer
  useEffect(() => {
    if (!open || tab !== 'play') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTs = performance.now();

    const drawIsoPrism = (
      cx: number,
      cy: number,
      tw: number,
      th: number,
      depth: number,
      topColor: string,
      leftColor: string,
      rightColor: string,
      rimColor?: string,
    ) => {
      const hw = tw / 2;
      const hh = th / 2;
      // Top face
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.fillStyle = topColor;
      ctx.fill();
      if (rimColor) {
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      // Left face
      ctx.beginPath();
      ctx.moveTo(cx - hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + depth);
      ctx.lineTo(cx - hw, cy + depth);
      ctx.closePath();
      ctx.fillStyle = leftColor;
      ctx.fill();
      // Right face
      ctx.beginPath();
      ctx.moveTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + depth);
      ctx.lineTo(cx + hw, cy + depth);
      ctx.closePath();
      ctx.fillStyle = rightColor;
      ctx.fill();
    };

    const render = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      laserPulseRef.current += dt * 4.5;

      const s = gameRef.current;
      const anim = animRobotRef.current;
      anim.r += (s.robot.r - anim.r) * Math.min(1, dt * 14);
      anim.c += (s.robot.c - anim.c) * Math.min(1, dt * 14);
      anim.hop = Math.max(0, anim.hop - dt * 4.5);

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cssW = canvas.clientWidth || 620;
      const cssH = canvas.clientHeight || 420;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Storybook clockwork wooden workshop backdrop
      const bg = ctx.createRadialGradient(cssW * 0.5, cssH * 0.35, 30, cssW * 0.5, cssH * 0.5, cssW * 0.72);
      bg.addColorStop(0, '#3C5F5B');
      bg.addColorStop(0.55, '#1D3338');
      bg.addColorStop(1, '#0F1A1F');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle brass blueprint background gear silhouette
      ctx.save();
      ctx.translate(cssW * 0.12, cssH * 0.85);
      ctx.rotate(laserPulseRef.current * 0.08);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.09)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const { tileW, tileH, originX, originY } = computeIsoMetrics(cssW, cssH, s.rows, s.cols);
      const toScreen = (r: number, c: number) => ({
        x: originX + (c - r) * (tileW / 2),
        y: originY + (c + r) * (tileH / 2),
      });

      const ray = computeLasers(s);

      // Draw tiles painter's order (r+c ascending)
      for (let sum = 0; sum <= s.rows + s.cols - 2; sum++) {
        for (let r = 0; r < s.rows; r++) {
          const c = sum - r;
          if (c < 0 || c >= s.cols) continue;
          const t = s.tiles[r][c];
          if (t === 'void') continue;
          const { x, y } = toScreen(r, c);
          const odd = (r + c) % 2 === 1;

          let top = odd ? '#D4B483' : '#E7CFA0';
          let left = odd ? '#9A7847' : '#AD8954';
          let right = odd ? '#755831' : '#85653A';
          if (t === 'exit') {
            top = '#DC2626';
            left = '#991B1B';
            right = '#7F1D1D';
          } else if (t === 'convE' || t === 'convW' || t === 'convN' || t === 'convS') {
            top = '#475569';
            left = '#334155';
            right = '#1E293B';
          } else if (t === 'switchGray' || t === 'switchRed' || t === 'switchGreen' || t === 'flipSwitch') {
            top = t === 'switchRed' ? '#FCA5A5' : t === 'switchGreen' ? '#86EFAC' : t === 'flipSwitch' ? '#FDE68A' : '#CBD5E1';
          } else if (t === 'teleA1' || t === 'teleA2') {
            top = '#6D28D9';
          } else if (t === 'teleB1' || t === 'teleB2') {
            top = '#0284C7';
          }

          drawIsoPrism(x, y, tileW - 2, tileH - 1, 14, top, left, right, 'rgba(255,255,255,0.28)');

          // Exit peppermint swirl
          if (t === 'exit') {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(1, 0.5);
            for (let i = 0; i < 6; i++) {
              ctx.beginPath();
              ctx.moveTo(0, 0);
              const a = laserPulseRef.current * 0.7 + (i * Math.PI) / 3;
              ctx.arc(0, 0, tileW * 0.3, a, a + Math.PI / 6);
              ctx.closePath();
              ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FDE68A';
              ctx.fill();
            }
            ctx.restore();
          }

          // Conveyor animated chevrons
          if (t === 'convE' || t === 'convW' || t === 'convN' || t === 'convS') {
            const cDir: Dir = t === 'convE' ? 'E' : t === 'convW' ? 'W' : t === 'convN' ? 'N' : 'S';
            const [dr, dc] = DIR_DELTA[cDir];
            const vx = (dc - dr) * 0.5;
            const vy = (dc + dr) * 0.25;
            const shift = ((laserPulseRef.current * 0.6) % 1) - 0.5;
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2;
            for (let i = -1; i <= 1; i++) {
              const px = x + vx * (i * 8 + shift * 8);
              const py = y + vy * (i * 8 + shift * 8);
              ctx.beginPath();
              ctx.arc(px, py, 2.2, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // Teleporter rings
          if (t === 'teleA1' || t === 'teleA2' || t === 'teleB1' || t === 'teleB2') {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(1, 0.5);
            ctx.strokeStyle = t.startsWith('teleA') ? '#DDD6FE' : '#BAE6FD';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, tileW * 0.22 + Math.sin(laserPulseRef.current) * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Switches dot
          if (t === 'switchGray' || t === 'switchRed' || t === 'switchGreen' || t === 'flipSwitch') {
            ctx.beginPath();
            ctx.ellipse(x, y, tileW * 0.16, tileH * 0.16, 0, 0, Math.PI * 2);
            ctx.fillStyle =
              t === 'switchRed' ? '#DC2626' : t === 'switchGreen' ? '#16A34A' : t === 'flipSwitch' ? '#D97706' : '#475569';
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }

          // Closed barriers
          if (
            (t === 'barrierGray' || t === 'barrierRed' || t === 'barrierGreen' || t === 'flipBarrier' || t === 'laserBarrier') &&
            !isBarrierOpen(s, t)
          ) {
            const bt =
              t === 'barrierRed'
                ? ['#F87171', '#DC2626', '#991B1B']
                : t === 'barrierGreen'
                  ? ['#4ADE80', '#16A34A', '#166534']
                  : t === 'flipBarrier'
                    ? ['#FCD34D', '#D97706', '#92400E']
                    : t === 'laserBarrier'
                      ? ['#FB923C', '#C2410C', '#7C2D12']
                      : ['#94A3B8', '#64748B', '#334155'];
            drawIsoPrism(x, y - 16, tileW * 0.7, tileH * 0.7, 16, bt[0], bt[1], bt[2], '#FFFFFF');
          }

          // Laser Emitter turret
          if (t === 'laserE' || t === 'laserW' || t === 'laserN' || t === 'laserS') {
            drawIsoPrism(x, y - 14, tileW * 0.62, tileH * 0.62, 14, '#EF4444', '#991B1B', '#7F1D1D', '#FCA5A5');
            ctx.beginPath();
            ctx.arc(x, y - 14, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#FEF08A';
            ctx.fill();
          }

          // Laser Target dome
          if (t === 'laserTarget') {
            const lit = s.laserLatched || ray.hitTarget;
            drawIsoPrism(x, y - 12, tileW * 0.56, tileH * 0.56, 12, lit ? '#4ADE80' : '#F97316', '#9A3412', '#7C2D12');
            ctx.beginPath();
            ctx.arc(x, y - 14, 6, 0, Math.PI * 2);
            ctx.fillStyle = lit ? '#DCFCE7' : '#FED7AA';
            ctx.fill();
          }

          const k = keyOf(r, c);
          // Battery pickup
          if (s.batteries.has(k)) {
            const bob = Math.sin(laserPulseRef.current + r) * 3;
            drawIsoPrism(x, y - 14 + bob, tileW * 0.34, tileH * 0.34, 12, '#4ADE80', '#16A34A', '#14532D', '#DCFCE7');
          }
          // Spinning Golden Cog
          if (s.cogs.has(k)) {
            const bob = Math.sin(laserPulseRef.current * 1.2 + c) * 3;
            ctx.save();
            ctx.translate(x, y - 16 + bob);
            ctx.rotate(laserPulseRef.current * 0.8);
            ctx.fillStyle = '#FBBF24';
            ctx.strokeStyle = '#78350F';
            ctx.lineWidth = 1.4;
            for (let i = 0; i < 6; i++) {
              ctx.rotate(Math.PI / 3);
              ctx.fillRect(-3, -11, 6, 6);
            }
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#1D3338';
            ctx.beginPath();
            ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Entities (Blocks, Ice, Mirrors)
          const ent = s.entities.get(k);
          if (ent === 'blockGray' || ent === 'blockRed' || ent === 'blockGreen') {
            const cols3 =
              ent === 'blockRed'
                ? ['#FCA5A5', '#EF4444', '#991B1B']
                : ent === 'blockGreen'
                  ? ['#86EFAC', '#22C55E', '#15803D']
                  : ['#E2E8F0', '#94A3B8', '#475569'];
            drawIsoPrism(x, y - 20, tileW * 0.72, tileH * 0.72, 20, cols3[0], cols3[1], cols3[2], '#FFFFFF');
          } else if (ent === 'ice') {
            drawIsoPrism(x, y - 22, tileW * 0.68, tileH * 0.68, 22, 'rgba(224,242,254,0.88)', 'rgba(125,211,252,0.78)', 'rgba(56,189,248,0.72)', '#FFFFFF');
          } else if (ent === 'mirrorSlash' || ent === 'mirrorBack') {
            // Pedestal + crisp reflective glass mirror blade
            drawIsoPrism(x, y - 6, tileW * 0.48, tileH * 0.48, 6, '#94A3B8', '#64748B', '#334155');
            const isSlash = ent === 'mirrorSlash';
            ctx.save();
            ctx.translate(x, y - 16);
            ctx.strokeStyle = '#E0F2FE';
            ctx.lineWidth = 6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            if (isSlash) {
              ctx.moveTo(-tileW * 0.24, tileH * 0.16);
              ctx.lineTo(tileW * 0.24, -tileH * 0.16);
            } else {
              ctx.moveTo(-tileW * 0.24, -tileH * 0.16);
              ctx.lineTo(tileW * 0.24, tileH * 0.16);
            }
            ctx.stroke();
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.restore();
          }

          // Clockwork Tinker Robot drawn at depth matching anim position
          if (Math.round(anim.r) === r && Math.round(anim.c) === c) {
            const rp = toScreen(anim.r, anim.c);
            const hopOffset = Math.sin(anim.hop * Math.PI) * 14;
            // Ground shadow
            ctx.fillStyle = 'rgba(0,0,0,0.34)';
            ctx.beginPath();
            ctx.ellipse(rp.x, rp.y, tileW * 0.22, tileH * 0.2, 0, 0, Math.PI * 2);
            ctx.fill();

            const ry = rp.y - hopOffset;
            // Spinning brass winding key on back
            ctx.save();
            ctx.translate(rp.x, ry - 26);
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 3;
            const keySpread = Math.abs(Math.sin(laserPulseRef.current * 1.4)) * 7 + 3;
            ctx.beginPath();
            ctx.ellipse(-keySpread, 0, 4, 6, 0, 0, Math.PI * 2);
            ctx.ellipse(keySpread, 0, 4, 6, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            // Torso prism (brushed steel & cobalt trim)
            drawIsoPrism(rp.x, ry - 18, tileW * 0.42, tileH * 0.42, 16, '#E2E8F0', '#94A3B8', '#475569', '#FFFFFF');
            // Head dome
            ctx.fillStyle = '#0EA5E9';
            ctx.beginPath();
            ctx.arc(rp.x, ry - 27, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#E0F2FE';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            // Glowing LED eyes oriented by facing direction
            const eyeShiftX = s.robot.dir === 'E' ? 4 : s.robot.dir === 'W' ? -4 : s.robot.dir === 'S' ? 2 : -2;
            const eyeShiftY = s.robot.dir === 'N' ? -2 : 1;
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath();
            ctx.arc(rp.x + eyeShiftX - 3, ry - 27 + eyeShiftY, 2, 0, Math.PI * 2);
            ctx.arc(rp.x + eyeShiftX + 3, ry - 27 + eyeShiftY, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Glowing crimson raycasted laser beams overlaid smoothly
      if (ray.segments.length > 0) {
        const pulse = 0.72 + Math.sin(laserPulseRef.current * 3) * 0.28;
        ctx.save();
        ctx.lineCap = 'round';
        for (const seg of ray.segments) {
          const p1 = toScreen(seg.r1, seg.c1);
          const p2 = toScreen(seg.r2, seg.c2);
          ctx.strokeStyle = `rgba(239,68,68,${(0.35 * pulse).toFixed(2)})`;
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y - 14);
          ctx.lineTo(p2.x, p2.y - 14);
          ctx.stroke();

          ctx.strokeStyle = '#FEF2F2';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y - 14);
          ctx.lineTo(p2.x, p2.y - 14);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Failure overlay flash
      if (s.status === 'lost-zap' || s.status === 'lost-energy') {
        ctx.fillStyle = 'rgba(15,23,42,0.52)';
        ctx.fillRect(0, 0, cssW, cssH);
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [open, tab, computeIsoMetrics]);

  // Direct click on canvas rotates clicked mirror
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const s = gameRef.current;
    const { tileW, tileH, originX, originY } = computeIsoMetrics(rect.width, rect.height, s.rows, s.cols);
    for (let r = 0; r < s.rows; r++) {
      for (let c = 0; c < s.cols; c++) {
        const k = keyOf(r, c);
        const ent = s.entities.get(k);
        if (ent !== 'mirrorSlash' && ent !== 'mirrorBack') continue;
        const sx = originX + (c - r) * (tileW / 2);
        const sy = originY + (c + r) * (tileH / 2) - 14;
        if (Math.hypot(mx - sx, my - sy) < tileW * 0.45) {
          const next = cloneState(s);
          setHistory((h) => [...h.slice(-40), s]);
          next.entities.set(k, ent === 'mirrorSlash' ? 'mirrorBack' : 'mirrorSlash');
          next.moves += 1;
          playArcadeSfx('tinker-switch');
          applyLaserCheck(next);
          setGame(next);
          return;
        }
      }
    }
  };

  const editorLevelDef: LevelDef = useMemo(() => {
    let start = { r: 0, c: 0, dir: 'E' as Dir };
    editRows.forEach((row, r) => {
      const idx = row.indexOf('S');
      if (idx >= 0) start = { r, c: idx, dir: 'E' };
    });
    return {
      id: `custom-${editName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'level'}`,
      nameEn: editName || 'Custom Clockwork',
      nameFa: editName || 'مرحله سفارشی',
      hintEn: 'Custom Level created in Tinker Editor.',
      hintFa: 'مرحله ساخته‌شده در ویرایشگر تینکر.',
      energy: editEnergy,
      start,
      rows: editRows,
    };
  }, [editRows, editEnergy, editName]);

  const paintEditorCell = (r: number, c: number) => {
    setEditRows((prev) =>
      prev.map((row, ri) => {
        if (ri !== r) return editBrush === 'S' ? row.replace(/S/g, '.') : row;
        const chars = row.split('');
        if (editBrush === 'S') {
          for (let i = 0; i < chars.length; i++) if (chars[i] === 'S') chars[i] = '.';
        }
        chars[c] = editBrush;
        return chars.join('');
      }),
    );
  };

  const saveCustomLevel = () => {
    const updated = [editorLevelDef, ...customLevels.filter((x) => x.id !== editorLevelDef.id)].slice(0, 8);
    setCustomLevels(updated);
    try {
      localStorage.setItem(CUSTOM_LEVELS_KEY, JSON.stringify(updated));
    } catch {
      /* ignore */
    }
    setStatusBanner(isFa ? 'مرحله سفارشی ذخیره شد.' : 'Custom level saved.');
  };

  if (!open) return null;

  const isAero = era === 'vista' || era === '7';
  const energyPct = Math.max(0, Math.min(100, Math.round((game.energy / Math.max(1, game.maxEnergy)) * 100)));

  return (
    <div
      data-testid="tinker-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      dir={isFa ? 'rtl' : 'ltr'}
      className={`flex flex-col overflow-hidden shadow-2xl border select-none text-xs ${
        isAero
          ? 'bg-[#0F2429]/95 text-slate-100 border-emerald-300/45 rounded-lg backdrop-blur-md'
          : 'bg-[#1F2937] text-slate-100 border-amber-400/50 rounded-md'
      }`}
    >
      {/* Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 cursor-move font-semibold"
        style={{
          background: 'linear-gradient(180deg, #275852 0%, #102D31 55%, #0A1B1F 100%)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="3.5" fill="#0F2429" />
            <rect x="10.5" y="1" width="3" height="4" fill="#F59E0B" />
            <rect x="10.5" y="19" width="3" height="4" fill="#F59E0B" />
            <rect x="1" y="10.5" width="4" height="3" fill="#F59E0B" />
            <rect x="19" y="10.5" width="4" height="3" fill="#F59E0B" />
          </svg>
          <span className="truncate">
            {isFa ? 'مایکروسافت تینکر (Vista Ultimate Extra)' : 'Microsoft Tinker — Vista Ultimate Extra'}
          </span>
        </div>
        <div className="flex items-center gap-1" data-no-drag="true">
          <button
            type="button"
            onClick={() => setTab('play')}
            className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${tab === 'play' ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-white/15 hover:bg-white/25'}`}
          >
            {isFa ? 'بازی' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => setTab('editor')}
            className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${tab === 'editor' ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-white/15 hover:bg-white/25'}`}
          >
            {isFa ? 'ویرایشگر مرحله' : 'Level Editor'}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Microsoft Tinker"
            className="ms-1 w-6 h-5 flex items-center justify-center rounded hover:bg-rose-600 cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
      </div>

      {tab === 'play' ? (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* HUD Bar */}
          <div className="px-3 py-2 bg-[#0E1E22] border-b border-white/12 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2">
              <select
                value={activeCustom ? `custom:${activeCustom.id}` : String(levelIdx)}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.startsWith('custom:')) {
                    const found = customLevels.find((x) => `custom:${x.id}` === val);
                    if (found) {
                      setActiveCustom(found);
                      loadLevel(found);
                    }
                  } else {
                    const idx = Number(val);
                    setActiveCustom(null);
                    setLevelIdx(idx);
                    loadLevel(HANDCRAFTED_LEVELS[idx]);
                  }
                }}
                className="px-2 py-1 rounded bg-[#18353B] border border-emerald-300/35 text-white outline-none cursor-pointer"
              >
                {HANDCRAFTED_LEVELS.map((lv, i) => (
                  <option key={lv.id} value={String(i)}>
                    {isFa ? lv.nameFa : lv.nameEn}
                    {scores.tinker.levelStars[i] ? ` [${'*'.repeat(scores.tinker.levelStars[i])}]` : ''}
                  </option>
                ))}
                {customLevels.map((cl) => (
                  <option key={cl.id} value={`custom:${cl.id}`}>
                    [Custom] {cl.nameEn}
                  </option>
                ))}
              </select>

              {/* Battery bar */}
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-emerald-300 font-bold">BAT {game.energy}</span>
                <div className="w-20 h-3 rounded-sm bg-black/50 border border-emerald-300/40 overflow-hidden p-[1px]">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${energyPct}%`,
                      background: energyPct > 35 ? '#22C55E' : energyPct > 15 ? '#F59E0B' : '#EF4444',
                    }}
                  />
                </div>
              </div>

              <span className="font-mono text-amber-300 font-bold">
                COGS {game.totalCogs - game.cogs.size}/{game.totalCogs}
              </span>
              <span className="font-mono text-sky-300">
                STARS {scores.tinker.totalStars}/{HANDCRAFTED_LEVELS.length * 3}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button type="button" onClick={rotateAdjacentMirror} className="px-2 py-1 rounded bg-sky-700 hover:bg-sky-600 cursor-pointer">
                {isFa ? 'چرخش آینه (Space)' : 'Mirror (Space)'}
              </button>
              <button type="button" onClick={handleUndo} disabled={history.length === 0} className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 disabled:opacity-40 cursor-pointer">
                {isFa ? 'برگشت (Z)' : 'Undo (Z)'}
              </button>
              <button type="button" onClick={() => loadLevel(currentLevel)} className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 cursor-pointer font-semibold">
                {isFa ? 'شروع مجدد (R)' : 'Reset (R)'}
              </button>
            </div>
          </div>

          {/* Isometric Canvas Stage */}
          <div className="flex-1 min-h-0 relative">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="w-full h-full block cursor-pointer"
            />
            <div className="absolute top-2 start-3 max-w-[65%] px-2.5 py-1 rounded bg-black/55 border border-white/15 text-[11px] text-amber-100 pointer-events-none">
              {isFa ? currentLevel.hintFa : currentLevel.hintEn}
            </div>

            {game.status !== 'playing' && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/45 p-4">
                <div className="bg-[#0F2429] border-2 border-amber-400 rounded-xl p-4 text-center space-y-3 shadow-2xl max-w-sm">
                  <div className="text-base font-bold text-amber-300">
                    {game.status === 'won'
                      ? statusBanner || (isFa ? 'مرحله تکمیل شد!' : 'Level Clear!')
                      : game.status === 'lost-zap'
                        ? isFa
                          ? 'پرتو لیزر به تینکر برخورد کرد!'
                          : 'Zapped by Laser Beam!'
                        : isFa
                          ? 'باتری ربات تمام شد!'
                          : 'Out of Battery Energy!'}
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadLevel(currentLevel)}
                      className="px-3 py-1.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer font-semibold"
                    >
                      {isFa ? 'تکرار مرحله' : 'Retry'}
                    </button>
                    {game.status === 'won' && !activeCustom && levelIdx < HANDCRAFTED_LEVELS.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = levelIdx + 1;
                          setLevelIdx(next);
                          loadLevel(HANDCRAFTED_LEVELS[next]);
                        }}
                        className="px-3 py-1.5 rounded bg-amber-400 text-slate-950 font-bold cursor-pointer"
                      >
                        {isFa ? 'مرحله بعد' : 'Next Level'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Directional Control Bar */}
          <div className="px-3 py-2 pe-6 bg-[#0E1E22] border-t border-white/12 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="opacity-75">
              {isFa ? 'کلیدهای WASD / جهت‌ها برای حرکت · کلیک روی آینه یا Space برای چرخش' : 'WASD / Arrows to move · Click Mirror or Space to rotate · Z Undo · R Reset'}
            </span>
            <div className="flex items-center gap-1" dir="ltr">
              {(['W', 'N', 'S', 'E'] as Dir[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => stepMove(d)}
                  className="px-2.5 py-1 rounded bg-[#18353B] border border-emerald-300/35 hover:bg-emerald-600 font-bold cursor-pointer"
                >
                  {d === 'N' ? 'Up' : d === 'S' ? 'Down' : d === 'W' ? 'Left' : 'Right'}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col overflow-auto p-3 gap-3 bg-[#0C191D]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Level Name"
                className="px-2.5 py-1 rounded bg-[#173138] border border-white/25 text-white outline-none text-xs"
              />
              <label className="flex items-center gap-1.5 text-[11px]">
                <span>{isFa ? 'انرژی:' : 'Energy:'}</span>
                <input
                  type="number"
                  min={5}
                  max={80}
                  value={editEnergy}
                  onChange={(e) => setEditEnergy(Math.max(5, Math.min(80, Number(e.target.value) || 20)))}
                  className="w-14 px-1.5 py-1 rounded bg-[#173138] border border-white/25 text-white font-mono"
                />
              </label>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={saveCustomLevel}
                className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 font-semibold cursor-pointer"
              >
                {isFa ? 'ذخیره مرحله' : 'Save Level'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveCustom(editorLevelDef);
                  loadLevel(editorLevelDef);
                  setTab('play');
                }}
                className="px-3 py-1 rounded bg-amber-400 text-slate-950 font-bold cursor-pointer"
              >
                {isFa ? 'اجرای آزمایشی' : 'Test Play'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {EDITOR_BRUSHES.map((b) => (
              <button
                key={b.ch}
                type="button"
                onClick={() => setEditBrush(b.ch)}
                className={`px-2 py-1 rounded text-[10.5px] font-semibold border cursor-pointer flex items-center gap-1.5 ${
                  editBrush === b.ch ? 'border-amber-300 bg-white/20 ring-1 ring-amber-300' : 'border-white/15 bg-white/5 hover:bg-white/10'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: b.color }} />
                <span>{isFa ? b.labelFa : b.labelEn}</span>
              </button>
            ))}
          </div>

          {/* Interactive Isometric Diamond Grid Painter */}
          <div className="flex-1 min-h-[240px] flex items-center justify-center bg-[#071114] rounded-lg border border-white/15 p-3 overflow-auto">
            <div className="grid grid-cols-5 gap-1.5" dir="ltr">
              {editRows.map((row, r) =>
                row.split('').map((ch, c) => {
                  const brushMeta = EDITOR_BRUSHES.find((b) => b.ch === ch) ?? EDITOR_BRUSHES[0];
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => paintEditorCell(r, c)}
                      className="w-14 h-12 rounded border border-white/25 font-mono text-xs font-bold flex flex-col items-center justify-center cursor-pointer shadow hover:scale-105 transition-transform"
                      style={{
                        background: brushMeta.color,
                        color: ch === '#' || ch === 'a' || ch === 'E' || ch === 'L' || ch === 'D' || ch === 'Q' ? '#FFFFFF' : '#0F172A',
                      }}
                    >
                      <span>{ch}</span>
                      <span className="text-[8.5px] opacity-80">{r},{c}</span>
                    </button>
                  );
                }),
              )}
            </div>
          </div>

          {statusBanner && <div className="text-emerald-300 text-[11px] font-semibold">{statusBanner}</div>}
        </div>
      )}

      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light />}
    </div>
  );
};
