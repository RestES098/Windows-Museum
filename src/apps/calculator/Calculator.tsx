/**
 * Phase 5C-1: Ground-Up 9-Era 3-Mode Calculator + Unit Converter
 * - Authentic Era Skins:
 *   * Win 1.0/3.1: 16-bit sharp monochrome/silver keypad
 *   * Win 95/98 SE/XP: Beveled #C0C0C0 / #ECE9D8 keys with BLUE digits, RED operators, sunken LCD
 *   * Win Vista/7: Glossy Aero Glass blue-tinted buttons & sky LCD readout
 *   * Win 8/8.1: Razor-flat 0px Metro keypad
 *   * Win 10/11: Fluent 2 Light & Dark layout, hamburger mode switcher, collapsible History/Memory
 * - 3 Full Modes + Converter:
 *   * Standard: arithmetic, %, 1/x, x², √x, ±, real MC/MR/MS/M+/M- memory, clickable History Tape
 *   * Scientific: safe recursive-descent expression parser (ZERO eval!), sin/cos/tan (DEG|RAD),
 *                 log, ln, 10^x, x^y, n!, |x|, π, e, parentheses ( ), EXP
 *   * Programmer: 32-bit integer math, synchronized HEX | DEC | OCT | BIN, A-F keys, AND/OR/XOR/NOT/<</>>
 *   * Converter (Win 10/11): Data, Length, Temperature, Time, Speed
 * - Full physical keyboard support when focused.
 * - Zero Unicode emojis — inline SVGs only.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { useWindowManager } from '../../kernel/windowManager';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

type CalcMode = 'standard' | 'scientific' | 'programmer' | 'converter';
type StdOp = '+' | '-' | '*' | '/';
type ProgBase = 16 | 10 | 8 | 2;
type ProgOp = '+' | '-' | '*' | '/' | 'AND' | 'OR' | 'XOR' | 'LSH' | 'RSH';
type ConvCategory = 'data' | 'length' | 'temp' | 'time' | 'speed';

interface HistoryItem {
  id: string;
  expr: string;
  result: string;
}

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) return NaN;
  if (n > 170) return Infinity;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/**
 * Safe recursive-descent math expression evaluator (supports + - * / ^ ( ) unary -).
 * ZERO eval() / ZERO new Function().
 */
function safeEvaluateExpr(raw: string): number {
  const src = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');
  if (!src) return NaN;
  let pos = 0;

  const peek = () => src[pos];
  const consume = () => src[pos++];

  const parseExpr = (): number => {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const rhs = parsePower();
      val = op === '*' ? val * rhs : val / rhs;
    }
    return val;
  };

  const parsePower = (): number => {
    let val = parseUnary();
    if (peek() === '^') {
      consume();
      const rhs = parsePower();
      val = Math.pow(val, rhs);
    }
    return val;
  };

  const parseUnary = (): number => {
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    if (peek() === '(') {
      consume();
      const val = parseExpr();
      if (peek() === ')') consume();
      return val;
    }
    const start = pos;
    while (pos < src.length && /[0-9.eE]/.test(src[pos])) {
      if ((src[pos] === 'e' || src[pos] === 'E') && (src[pos + 1] === '+' || src[pos + 1] === '-')) {
        pos += 2;
      } else {
        pos++;
      }
    }
    const numStr = src.slice(start, pos);
    if (!numStr) return NaN;
    return Number(numStr);
  };

  const result = parseExpr();
  return pos === src.length ? result : NaN;
}

function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return 'Error';
  if (Math.abs(v) < 1e-14 && v !== 0) return v.toExponential(6);
  const rounded = Number(v.toPrecision(12));
  return String(rounded);
}

const CONV_UNITS: Record<ConvCategory, { labelEn: string; labelFa: string; units: Array<{ id: string; label: string; toBase: number }> }> = {
  data: {
    labelEn: 'Data',
    labelFa: 'حجم داده',
    units: [
      { id: 'B', label: 'Bytes (B)', toBase: 1 },
      { id: 'KB', label: 'Kilobytes (KB)', toBase: 1024 },
      { id: 'MB', label: 'Megabytes (MB)', toBase: 1024 ** 2 },
      { id: 'GB', label: 'Gigabytes (GB)', toBase: 1024 ** 3 },
      { id: 'TB', label: 'Terabytes (TB)', toBase: 1024 ** 4 },
    ],
  },
  length: {
    labelEn: 'Length',
    labelFa: 'طول',
    units: [
      { id: 'mm', label: 'Millimeters (mm)', toBase: 0.001 },
      { id: 'cm', label: 'Centimeters (cm)', toBase: 0.01 },
      { id: 'm', label: 'Meters (m)', toBase: 1 },
      { id: 'km', label: 'Kilometers (km)', toBase: 1000 },
      { id: 'in', label: 'Inches (in)', toBase: 0.0254 },
      { id: 'ft', label: 'Feet (ft)', toBase: 0.3048 },
      { id: 'mi', label: 'Miles (mi)', toBase: 1609.344 },
    ],
  },
  temp: {
    labelEn: 'Temperature',
    labelFa: 'دما',
    units: [
      { id: 'C', label: 'Celsius (°C)', toBase: 1 },
      { id: 'F', label: 'Fahrenheit (°F)', toBase: 1 },
      { id: 'K', label: 'Kelvin (K)', toBase: 1 },
    ],
  },
  time: {
    labelEn: 'Time',
    labelFa: 'زمان',
    units: [
      { id: 'ms', label: 'Milliseconds (ms)', toBase: 0.001 },
      { id: 's', label: 'Seconds (s)', toBase: 1 },
      { id: 'min', label: 'Minutes (min)', toBase: 60 },
      { id: 'hr', label: 'Hours (hr)', toBase: 3600 },
      { id: 'day', label: 'Days (day)', toBase: 86400 },
    ],
  },
  speed: {
    labelEn: 'Speed',
    labelFa: 'سرعت',
    units: [
      { id: 'ms', label: 'Meters/s (m/s)', toBase: 1 },
      { id: 'kmh', label: 'km/h', toBase: 1 / 3.6 },
      { id: 'mph', label: 'mph', toBase: 0.44704 },
      { id: 'kn', label: 'Knots', toBase: 0.514444 },
    ],
  },
};

function convertValue(cat: ConvCategory, value: number, fromId: string, toId: string): number {
  if (!Number.isFinite(value)) return NaN;
  if (cat === 'temp') {
    const celsius =
      fromId === 'C' ? value : fromId === 'F' ? ((value - 32) * 5) / 9 : value - 273.15;
    return toId === 'C' ? celsius : toId === 'F' ? (celsius * 9) / 5 + 32 : celsius + 273.15;
  }
  const units = CONV_UNITS[cat].units;
  const from = units.find((u) => u.id === fromId);
  const to = units.find((u) => u.id === toId);
  if (!from || !to) return NaN;
  return (value * from.toBase) / to.toBase;
}

export const Calculator: React.FC<AppWindowProps> = ({ windowId }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const activeId = useWindowManager((s) => s.activeId);

  const is16Bit = era === '1.0' || era === '3.1';
  const isClassic = era === '95' || era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin8 = era === '8';
  const isModern = era === '10' || era === '11';
  const isWin11 = era === '11';
  const isModernDark = isModern && darkMode === 1;

  const [mode, setMode] = useState<CalcMode>('standard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Standard state
  const [display, setDisplay] = useState('0');
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<StdOp | null>(null);
  const [waitingNext, setWaitingNext] = useState(false);
  const [exprHint, setExprHint] = useState('');
  const [memory, setMemory] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Scientific state
  const [sciExpr, setSciExpr] = useState('');
  const [sciAngle, setSciAngle] = useState<'DEG' | 'RAD'>('DEG');

  // Programmer state
  const [progBase, setProgBase] = useState<ProgBase>(10);
  const [progVal, setProgVal] = useState<number>(0);
  const [progAcc, setProgAcc] = useState<number | null>(null);
  const [progOp, setProgOp] = useState<ProgOp | null>(null);
  const [progWait, setProgWait] = useState(false);

  // Converter state
  const [convCat, setConvCat] = useState<ConvCategory>('data');
  const [convFrom, setConvFrom] = useState('MB');
  const [convTo, setConvTo] = useState('GB');
  const [convInput, setConvInput] = useState('1024');

  const pushHistory = useCallback((expr: string, result: string) => {
    setHistory((prev) => [{ id: `h-${Date.now()}-${Math.random()}`, expr, result }, ...prev].slice(0, 20));
  }, []);

  const inputDigit = useCallback((d: string) => {
    if (mode === 'scientific') {
      setSciExpr((e) => (e === '0' ? d : e + d));
      return;
    }
    if (mode === 'programmer') {
      const valid = progBase === 16 ? /^[0-9a-f]$/i : progBase === 10 ? /^[0-9]$/ : progBase === 8 ? /^[0-7]$/ : /^[01]$/;
      if (!valid.test(d)) return;
      const baseStr = progWait || progVal === 0 ? d : progVal.toString(progBase) + d;
      const parsed = parseInt(baseStr, progBase);
      if (Number.isFinite(parsed)) {
        setProgVal(parsed | 0);
        setProgWait(false);
      }
      return;
    }
    if (waitingNext || display === 'Error') {
      setDisplay(d === '.' ? '0.' : d);
      setWaitingNext(false);
    } else if (d === '.' && display.includes('.')) {
      return;
    } else {
      setDisplay(display === '0' && d !== '.' ? d : display + d);
    }
  }, [mode, waitingNext, display, progBase, progWait, progVal]);

  const applyStdOp = useCallback((nextOp: StdOp) => {
    const cur = Number(display);
    if (!Number.isFinite(cur)) return;
    if (acc !== null && op && !waitingNext) {
      const res = op === '+' ? acc + cur : op === '-' ? acc - cur : op === '*' ? acc * cur : cur === 0 ? NaN : acc / cur;
      const f = fmtNum(res);
      setDisplay(f);
      setAcc(Number.isFinite(res) ? res : null);
      setExprHint(`${f} ${nextOp}`);
    } else {
      setAcc(cur);
      setExprHint(`${display} ${nextOp}`);
    }
    setOp(nextOp);
    setWaitingNext(true);
  }, [display, acc, op, waitingNext]);

  const evalStd = useCallback(() => {
    if (acc === null || !op) return;
    const cur = Number(display);
    const res = op === '+' ? acc + cur : op === '-' ? acc - cur : op === '*' ? acc * cur : cur === 0 ? NaN : acc / cur;
    const f = fmtNum(res);
    const sym = op === '*' ? '×' : op === '/' ? '÷' : op;
    const eq = `${fmtNum(acc)} ${sym} ${fmtNum(cur)} =`;
    pushHistory(eq, f);
    setExprHint(eq);
    setDisplay(f);
    setAcc(null);
    setOp(null);
    setWaitingNext(true);
  }, [acc, op, display, pushHistory]);

  const clearAll = useCallback(() => {
    if (mode === 'scientific') {
      setSciExpr('');
      setDisplay('0');
      setExprHint('');
      return;
    }
    if (mode === 'programmer') {
      setProgVal(0);
      setProgAcc(null);
      setProgOp(null);
      setProgWait(false);
      return;
    }
    setDisplay('0');
    setAcc(null);
    setOp(null);
    setWaitingNext(false);
    setExprHint('');
  }, [mode]);

  const backspace = useCallback(() => {
    if (mode === 'scientific') {
      setSciExpr((e) => e.slice(0, -1));
      return;
    }
    if (mode === 'programmer') {
      const s = progVal.toString(progBase);
      const next = s.length <= 1 || (s.length === 2 && s.startsWith('-')) ? '0' : s.slice(0, -1);
      setProgVal(parseInt(next, progBase) | 0);
      return;
    }
    if (waitingNext) return;
    setDisplay((d) => (d.length <= 1 || d === 'Error' ? '0' : d.slice(0, -1)));
  }, [mode, waitingNext, progVal, progBase]);

  const applySciFunc = (fn: 'sin' | 'cos' | 'tan' | 'log' | 'ln' | 'pow10' | 'fact' | 'abs' | 'sqrt' | 'sq' | 'inv') => {
    const val = sciExpr.trim() ? safeEvaluateExpr(sciExpr) : Number(display);
    if (!Number.isFinite(val)) {
      setDisplay('Error');
      return;
    }
    const rad = sciAngle === 'DEG' ? (val * Math.PI) / 180 : val;
    let out = NaN;
    if (fn === 'sin') out = Math.sin(rad);
    else if (fn === 'cos') out = Math.cos(rad);
    else if (fn === 'tan') out = Math.tan(rad);
    else if (fn === 'log') out = Math.log10(val);
    else if (fn === 'ln') out = Math.log(val);
    else if (fn === 'pow10') out = Math.pow(10, val);
    else if (fn === 'fact') out = factorial(val);
    else if (fn === 'abs') out = Math.abs(val);
    else if (fn === 'sqrt') out = Math.sqrt(val);
    else if (fn === 'sq') out = val * val;
    else if (fn === 'inv') out = val === 0 ? NaN : 1 / val;
    const f = fmtNum(out);
    pushHistory(`${fn}(${fmtNum(val)})`, f);
    setDisplay(f);
    setExprHint(`${fn}(${fmtNum(val)}) =`);
    setSciExpr(f === 'Error' ? '' : f);
  };

  const evalSci = useCallback(() => {
    const expr = sciExpr.trim();
    if (!expr) return;
    const res = safeEvaluateExpr(expr);
    const f = fmtNum(res);
    pushHistory(`${expr} =`, f);
    setExprHint(`${expr} =`);
    setDisplay(f);
    setSciExpr(f === 'Error' ? '' : f);
  }, [sciExpr, pushHistory]);

  const applyProgOp = (nextOp: ProgOp) => {
    if (progAcc !== null && progOp && !progWait) {
      const a = progAcc | 0;
      const b = progVal | 0;
      const r =
        progOp === '+' ? (a + b) | 0 :
        progOp === '-' ? (a - b) | 0 :
        progOp === '*' ? Math.imul(a, b) :
        progOp === '/' ? (b === 0 ? 0 : Math.trunc(a / b) | 0) :
        progOp === 'AND' ? a & b :
        progOp === 'OR' ? a | b :
        progOp === 'XOR' ? a ^ b :
        progOp === 'LSH' ? a << (b & 31) :
        a >> (b & 31);
      setProgVal(r);
      setProgAcc(r);
    } else {
      setProgAcc(progVal | 0);
    }
    setProgOp(nextOp);
    setProgWait(true);
  };

  const evalProg = useCallback(() => {
    if (progAcc === null || !progOp) return;
    const a = progAcc | 0;
    const b = progVal | 0;
    const r =
      progOp === '+' ? (a + b) | 0 :
      progOp === '-' ? (a - b) | 0 :
      progOp === '*' ? Math.imul(a, b) :
      progOp === '/' ? (b === 0 ? 0 : Math.trunc(a / b) | 0) :
      progOp === 'AND' ? a & b :
      progOp === 'OR' ? a | b :
      progOp === 'XOR' ? a ^ b :
      progOp === 'LSH' ? a << (b & 31) :
      a >> (b & 31);
    pushHistory(`${a} ${progOp} ${b} =`, r.toString(progBase).toUpperCase());
    setProgVal(r);
    setProgAcc(null);
    setProgOp(null);
    setProgWait(true);
  }, [progAcc, progOp, progVal, progBase, pushHistory]);

  // Physical keyboard support when focused
  useEffect(() => {
    if (activeId !== windowId || mode === 'converter') return;
    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'SELECT') return;
      if (e.ctrlKey && e.key.toLowerCase() === 'c') {
        void navigator.clipboard?.writeText(mode === 'programmer' ? progVal.toString(progBase).toUpperCase() : display);
        return;
      }
      if (/^[0-9.]$/.test(e.key)) {
        inputDigit(e.key);
      } else if (mode === 'programmer' && progBase === 16 && /^[a-f]$/i.test(e.key)) {
        inputDigit(e.key.toUpperCase());
      } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
        e.preventDefault();
        if (mode === 'scientific') setSciExpr((s) => s + e.key);
        else if (mode === 'programmer') applyProgOp(e.key);
        else applyStdOp(e.key);
      } else if (mode === 'scientific' && (e.key === '(' || e.key === ')' || e.key === '^')) {
        setSciExpr((s) => s + e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        if (mode === 'scientific') evalSci();
        else if (mode === 'programmer') evalProg();
        else evalStd();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'Escape') {
        clearAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeId, windowId, mode, display, progVal, progBase, inputDigit, applyStdOp, evalStd, evalSci, evalProg, backspace, clearAll]);

  const convResult = useMemo(() => {
    const num = Number(convInput);
    const out = convertValue(convCat, num, convFrom, convTo);
    return fmtNum(out);
  }, [convCat, convInput, convFrom, convTo]);

  // Era skin classes
  const shellCls = is16Bit
    ? 'bg-white text-black font-mono'
    : isClassic
      ? 'bg-[#ECE9D8] text-black'
      : isAero
        ? 'bg-gradient-to-b from-[#EBF4FC] to-[#CFE0F5] text-slate-900'
        : isWin8
          ? 'bg-[#F0F0F0] text-slate-900'
          : isModernDark
            ? 'bg-[#202024] text-white'
            : 'bg-[#F3F3F5] text-slate-900';

  const lcdCls = is16Bit
    ? 'bg-white border-2 border-black text-black'
    : isClassic
      ? 'bg-white border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white text-black'
      : isAero
        ? 'bg-gradient-to-b from-[#E7F2FD] to-[#FFFFFF] border border-[#8E9CAD] rounded-sm text-slate-900'
        : isModernDark
          ? 'bg-transparent text-white'
          : 'bg-transparent text-slate-900';

  const keyBase = (variant: 'num' | 'op' | 'fn' | 'eq' = 'num') => {
    if (is16Bit) {
      return `border border-black font-mono font-bold cursor-pointer ${
        variant === 'eq' ? 'bg-black text-white' : 'bg-white hover:bg-neutral-200 text-black'
      }`;
    }
    if (isClassic) {
      const txt =
        variant === 'op' || variant === 'eq' ? 'text-[#B91C1C]' : variant === 'num' ? 'text-[#0000CC]' : 'text-[#000080]';
      return `border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] bg-[#ECE9D8] active:border-t-[#808080] active:border-l-[#808080] font-bold cursor-pointer ${txt}`;
    }
    if (isAero) {
      return `border border-[#8E9CAD] rounded-xs font-semibold cursor-pointer ${
        variant === 'eq'
          ? 'bg-gradient-to-b from-[#C7E0FA] to-[#87B8EE]'
          : variant === 'num'
            ? 'bg-gradient-to-b from-[#FFFFFF] to-[#EAF1FA] hover:from-[#FFF4CC] hover:to-[#FFE294]'
            : 'bg-gradient-to-b from-[#E2ECF7] to-[#CBDCEE]'
      }`;
    }
    if (isWin8) {
      return `rounded-none border border-black/15 font-semibold cursor-pointer ${
        variant === 'eq' ? 'bg-[#0078D7] text-white' : variant === 'num' ? 'bg-white hover:bg-slate-200' : 'bg-[#E3E3E3] hover:bg-slate-300'
      }`;
    }
    // Win 10 / 11 Fluent 2
    const rad = isWin11 ? 'rounded-lg' : 'rounded-[2px]';
    if (variant === 'eq') return `${rad} bg-[#0067C0] hover:brightness-110 text-white font-semibold cursor-pointer`;
    if (isModernDark) {
      return `${rad} border border-white/[0.06] cursor-pointer ${
        variant === 'num' ? 'bg-[#323238] hover:bg-[#3C3C44] text-white font-semibold' : 'bg-[#28282E] hover:bg-[#32323A] text-slate-200'
      }`;
    }
    return `${rad} border border-black/[0.06] cursor-pointer ${
      variant === 'num' ? 'bg-white hover:bg-slate-100 text-slate-900 font-semibold' : 'bg-[#EAEBEF] hover:bg-[#DFE1E7] text-slate-800'
    }`;
  };

  const modes: Array<{ id: CalcMode; en: string; fa: string }> = [
    { id: 'standard', en: 'Standard', fa: 'استاندارد' },
    { id: 'scientific', en: 'Scientific', fa: 'مهندسی' },
    { id: 'programmer', en: 'Programmer', fa: 'برنامه‌نویسی' },
    ...(isModern ? [{ id: 'converter' as const, en: 'Unit Converter', fa: 'تبدیل واحد' }] : []),
  ];

  const hexDisplay = (progVal >>> 0).toString(16).toUpperCase();
  const binDisplay = (progVal >>> 0).toString(2).replace(/(.{4})(?=.)/g, '$1 ');

  return (
    <div
      data-testid="calculator-app"
      className={`h-full w-full min-h-0 flex flex-col p-2 gap-1.5 select-none text-xs relative overflow-hidden ${shellCls}`}
      dir="ltr"
    >
      {/* Mode Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 relative z-20">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="w-7 h-7 rounded hover:bg-black/10 flex items-center justify-center cursor-pointer"
            title="Switch Calculator Mode"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
            </svg>
          </button>
          <span className="font-bold text-[12.5px] truncate">
            {modes.find((m) => m.id === mode)?.[isFa ? 'fa' : 'en'] ?? 'Standard'}
          </span>
          {memory !== null && (
            <span className="px-1.5 py-0.5 rounded bg-sky-600/20 text-sky-600 font-bold text-[10px]">M</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setHistoryOpen((v) => !v)}
          className="px-2 py-0.5 rounded hover:bg-black/10 text-[10.5px] font-semibold cursor-pointer"
        >
          {isFa ? 'تاریخچه' : 'History'} ({history.length})
        </button>

        {menuOpen && (
          <div className={`absolute start-0 top-full mt-1 w-44 p-1 rounded-xl border shadow-2xl z-40 space-y-0.5 ${isModernDark ? 'bg-[#2B2B30] border-white/15 text-white' : 'bg-white border-black/15 text-slate-900'}`}>
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  setMenuOpen(false);
                }}
                className={`w-full text-start px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  mode === m.id ? 'bg-[#0067C0] text-white' : 'hover:bg-black/8'
                }`}
              >
                {isFa ? m.fa : m.en}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* History Drawer */}
      {historyOpen && (
        <div className={`shrink-0 max-h-28 overflow-y-auto p-2 rounded-lg border text-[10.5px] space-y-1 ${isModernDark ? 'bg-black/30 border-white/10' : 'bg-white/80 border-black/15'}`}>
          {history.length === 0 ? (
            <div className="opacity-60">{isFa ? 'هنوز محاسبه‌ای ثبت نشده است' : 'No history yet'}</div>
          ) : (
            history.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  setDisplay(h.result);
                  setSciExpr(h.result);
                  setHistoryOpen(false);
                }}
                className="w-full text-end px-2 py-0.5 rounded hover:bg-sky-500/15 cursor-pointer"
              >
                <div className="opacity-60 text-[9.5px]">{h.expr}</div>
                <div className="font-bold">{h.result}</div>
              </button>
            ))
          )}
        </div>
      )}

      {/* UNIT CONVERTER MODE (Win 10 / 11) */}
      {mode === 'converter' ? (
        <div className="flex-1 min-h-0 flex flex-col gap-3 p-1 overflow-y-auto">
          <div className="flex gap-1 flex-wrap">
            {(Object.keys(CONV_UNITS) as ConvCategory[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setConvCat(c);
                  setConvFrom(CONV_UNITS[c].units[0].id);
                  setConvTo(CONV_UNITS[c].units[Math.min(1, CONV_UNITS[c].units.length - 1)].id);
                }}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer ${convCat === c ? 'bg-[#0067C0] text-white' : 'bg-black/8 hover:bg-black/15'}`}
              >
                {isFa ? CONV_UNITS[c].labelFa : CONV_UNITS[c].labelEn}
              </button>
            ))}
          </div>
          <div className="space-y-1">
            <input
              type="number"
              value={convInput}
              onChange={(e) => setConvInput(e.target.value)}
              className="w-full px-3 py-2 text-xl font-bold rounded-lg border border-current/20 bg-white text-black outline-none select-text"
            />
            <select value={convFrom} onChange={(e) => setConvFrom(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-current/20 bg-white text-black">
              {CONV_UNITS[convCat].units.map((u) => (
                <option key={u.id} value={u.id}>{u.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <div className="w-full px-3 py-2 text-2xl font-extrabold rounded-lg bg-[#0067C0]/12 border border-[#0067C0]/30 truncate select-text">
              {convResult}
            </div>
            <select value={convTo} onChange={(e) => setConvTo(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-current/20 bg-white text-black">
              {CONV_UNITS[convCat].units.map((u) => (
                <option key={u.id} value={u.id}>{u.label}</option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <>
          {/* LCD Readout */}
          <div className={`shrink-0 px-2.5 py-2 text-end flex flex-col justify-end min-h-[60px] ${lcdCls}`}>
            <div className="text-[10.5px] opacity-65 truncate min-h-[14px]">
              {mode === 'scientific' ? sciExpr || exprHint : exprHint}
            </div>
            <div className="text-2xl font-bold leading-tight truncate select-text font-mono">
              {mode === 'programmer' ? progVal.toString(progBase).toUpperCase() : display}
            </div>
          </div>

          {/* Programmer Multi-Base Synchronized Readout */}
          {mode === 'programmer' && (
            <div className="shrink-0 grid grid-cols-1 gap-0.5 text-[10.5px] font-mono">
              {(
                [
                  [16, 'HEX', hexDisplay],
                  [10, 'DEC', String(progVal)],
                  [8, 'OCT', (progVal >>> 0).toString(8)],
                  [2, 'BIN', binDisplay],
                ] as const
              ).map(([b, lbl, val]) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setProgBase(b)}
                  className={`flex items-center gap-2 px-2 py-0.5 rounded text-start cursor-pointer ${
                    progBase === b ? 'bg-[#0067C0]/20 border-s-2 border-[#0067C0] font-bold' : 'hover:bg-black/5 opacity-80'
                  }`}
                >
                  <span className="w-8 shrink-0">{lbl}</span>
                  <span className="truncate select-text">{val}</span>
                </button>
              ))}
            </div>
          )}

          {/* Memory Strip (Standard & Scientific) */}
          {mode !== 'programmer' && (
            <div className="shrink-0 grid grid-cols-5 gap-1 text-[10px]">
              <button type="button" onClick={() => setMemory(null)} className={`py-1 ${keyBase('fn')}`}>MC</button>
              <button type="button" onClick={() => memory !== null && setDisplay(fmtNum(memory))} className={`py-1 ${keyBase('fn')}`}>MR</button>
              <button type="button" onClick={() => setMemory(Number(display) || 0)} className={`py-1 ${keyBase('fn')}`}>MS</button>
              <button type="button" onClick={() => setMemory((m) => (m ?? 0) + (Number(display) || 0))} className={`py-1 ${keyBase('fn')}`}>M+</button>
              <button type="button" onClick={() => setMemory((m) => (m ?? 0) - (Number(display) || 0))} className={`py-1 ${keyBase('fn')}`}>M−</button>
            </div>
          )}

          {/* STANDARD KEYPAD */}
          {mode === 'standard' && (
            <div className="flex-1 min-h-0 grid grid-cols-4 gap-1 text-[12px]">
              <button type="button" onClick={() => setDisplay(fmtNum((Number(display) || 0) / 100))} className={keyBase('fn')}>%</button>
              <button type="button" onClick={() => setDisplay('0')} className={keyBase('fn')}>CE</button>
              <button type="button" onClick={clearAll} className={keyBase('fn')}>C</button>
              <button type="button" onClick={backspace} className={keyBase('fn')}>⌫</button>

              <button type="button" onClick={() => setDisplay(fmtNum(Number(display) === 0 ? NaN : 1 / Number(display)))} className={keyBase('fn')}>1/x</button>
              <button type="button" onClick={() => setDisplay(fmtNum(Number(display) ** 2))} className={keyBase('fn')}>x²</button>
              <button type="button" onClick={() => setDisplay(fmtNum(Math.sqrt(Number(display))))} className={keyBase('fn')}>√x</button>
              <button type="button" onClick={() => applyStdOp('/')} className={keyBase('op')}>÷</button>

              <button type="button" onClick={() => inputDigit('7')} className={keyBase('num')}>7</button>
              <button type="button" onClick={() => inputDigit('8')} className={keyBase('num')}>8</button>
              <button type="button" onClick={() => inputDigit('9')} className={keyBase('num')}>9</button>
              <button type="button" onClick={() => applyStdOp('*')} className={keyBase('op')}>×</button>

              <button type="button" onClick={() => inputDigit('4')} className={keyBase('num')}>4</button>
              <button type="button" onClick={() => inputDigit('5')} className={keyBase('num')}>5</button>
              <button type="button" onClick={() => inputDigit('6')} className={keyBase('num')}>6</button>
              <button type="button" onClick={() => applyStdOp('-')} className={keyBase('op')}>−</button>

              <button type="button" onClick={() => inputDigit('1')} className={keyBase('num')}>1</button>
              <button type="button" onClick={() => inputDigit('2')} className={keyBase('num')}>2</button>
              <button type="button" onClick={() => inputDigit('3')} className={keyBase('num')}>3</button>
              <button type="button" onClick={() => applyStdOp('+')} className={keyBase('op')}>+</button>

              <button type="button" onClick={() => setDisplay((d) => (d.startsWith('-') ? d.slice(1) : d === '0' ? '0' : `-${d}`))} className={keyBase('fn')}>±</button>
              <button type="button" onClick={() => inputDigit('0')} className={keyBase('num')}>0</button>
              <button type="button" onClick={() => inputDigit('.')} className={keyBase('num')}>.</button>
              <button type="button" onClick={evalStd} className={keyBase('eq')}>=</button>
            </div>
          )}

          {/* SCIENTIFIC KEYPAD */}
          {mode === 'scientific' && (
            <div className="flex-1 min-h-0 grid grid-cols-5 gap-1 text-[10.5px]">
              <button type="button" onClick={() => setSciAngle((a) => (a === 'DEG' ? 'RAD' : 'DEG'))} className={keyBase('fn')}>{sciAngle}</button>
              <button type="button" onClick={() => applySciFunc('sin')} className={keyBase('fn')}>sin</button>
              <button type="button" onClick={() => applySciFunc('cos')} className={keyBase('fn')}>cos</button>
              <button type="button" onClick={() => applySciFunc('tan')} className={keyBase('fn')}>tan</button>
              <button type="button" onClick={clearAll} className={keyBase('op')}>C</button>

              <button type="button" onClick={() => applySciFunc('log')} className={keyBase('fn')}>log</button>
              <button type="button" onClick={() => applySciFunc('ln')} className={keyBase('fn')}>ln</button>
              <button type="button" onClick={() => applySciFunc('pow10')} className={keyBase('fn')}>10^x</button>
              <button type="button" onClick={() => applySciFunc('fact')} className={keyBase('fn')}>n!</button>
              <button type="button" onClick={backspace} className={keyBase('fn')}>⌫</button>

              <button type="button" onClick={() => setSciExpr((s) => s + '(')} className={keyBase('fn')}>(</button>
              <button type="button" onClick={() => setSciExpr((s) => s + ')')} className={keyBase('fn')}>)</button>
              <button type="button" onClick={() => setSciExpr((s) => s + '^')} className={keyBase('fn')}>x^y</button>
              <button type="button" onClick={() => applySciFunc('abs')} className={keyBase('fn')}>|x|</button>
              <button type="button" onClick={() => setSciExpr((s) => s + '/')} className={keyBase('op')}>÷</button>

              <button type="button" onClick={() => setSciExpr((s) => s + String(Math.PI))} className={keyBase('fn')}>π</button>
              <button type="button" onClick={() => inputDigit('7')} className={keyBase('num')}>7</button>
              <button type="button" onClick={() => inputDigit('8')} className={keyBase('num')}>8</button>
              <button type="button" onClick={() => inputDigit('9')} className={keyBase('num')}>9</button>
              <button type="button" onClick={() => setSciExpr((s) => s + '*')} className={keyBase('op')}>×</button>

              <button type="button" onClick={() => setSciExpr((s) => s + String(Math.E))} className={keyBase('fn')}>e</button>
              <button type="button" onClick={() => inputDigit('4')} className={keyBase('num')}>4</button>
              <button type="button" onClick={() => inputDigit('5')} className={keyBase('num')}>5</button>
              <button type="button" onClick={() => inputDigit('6')} className={keyBase('num')}>6</button>
              <button type="button" onClick={() => setSciExpr((s) => s + '-')} className={keyBase('op')}>−</button>

              <button type="button" onClick={() => setSciExpr((s) => s + 'e+')} className={keyBase('fn')}>EXP</button>
              <button type="button" onClick={() => inputDigit('1')} className={keyBase('num')}>1</button>
              <button type="button" onClick={() => inputDigit('2')} className={keyBase('num')}>2</button>
              <button type="button" onClick={() => inputDigit('3')} className={keyBase('num')}>3</button>
              <button type="button" onClick={() => setSciExpr((s) => s + '+')} className={keyBase('op')}>+</button>

              <button type="button" onClick={() => applySciFunc('sqrt')} className={keyBase('fn')}>√x</button>
              <button type="button" onClick={() => applySciFunc('sq')} className={keyBase('fn')}>x²</button>
              <button type="button" onClick={() => inputDigit('0')} className={keyBase('num')}>0</button>
              <button type="button" onClick={() => inputDigit('.')} className={keyBase('num')}>.</button>
              <button type="button" onClick={evalSci} className={keyBase('eq')}>=</button>
            </div>
          )}

          {/* PROGRAMMER KEYPAD */}
          {mode === 'programmer' && (
            <div className="flex-1 min-h-0 grid grid-cols-5 gap-1 text-[10.5px] font-mono">
              <button type="button" disabled={progBase < 16} onClick={() => inputDigit('A')} className={`${keyBase('fn')} disabled:opacity-30`}>A</button>
              <button type="button" onClick={() => applyProgOp('AND')} className={keyBase('fn')}>AND</button>
              <button type="button" onClick={() => applyProgOp('OR')} className={keyBase('fn')}>OR</button>
              <button type="button" onClick={() => applyProgOp('XOR')} className={keyBase('fn')}>XOR</button>
              <button type="button" onClick={() => setProgVal(~progVal | 0)} className={keyBase('fn')}>NOT</button>

              <button type="button" disabled={progBase < 16} onClick={() => inputDigit('B')} className={`${keyBase('fn')} disabled:opacity-30`}>B</button>
              <button type="button" onClick={() => applyProgOp('LSH')} className={keyBase('fn')}>&lt;&lt;</button>
              <button type="button" onClick={() => applyProgOp('RSH')} className={keyBase('fn')}>&gt;&gt;</button>
              <button type="button" onClick={clearAll} className={keyBase('op')}>C</button>
              <button type="button" onClick={backspace} className={keyBase('fn')}>⌫</button>

              <button type="button" disabled={progBase < 16} onClick={() => inputDigit('C')} className={`${keyBase('fn')} disabled:opacity-30`}>C</button>
              <button type="button" disabled={progBase < 8} onClick={() => inputDigit('7')} className={`${keyBase('num')} disabled:opacity-30`}>7</button>
              <button type="button" disabled={progBase < 10} onClick={() => inputDigit('8')} className={`${keyBase('num')} disabled:opacity-30`}>8</button>
              <button type="button" disabled={progBase < 10} onClick={() => inputDigit('9')} className={`${keyBase('num')} disabled:opacity-30`}>9</button>
              <button type="button" onClick={() => applyProgOp('/')} className={keyBase('op')}>÷</button>

              <button type="button" disabled={progBase < 16} onClick={() => inputDigit('D')} className={`${keyBase('fn')} disabled:opacity-30`}>D</button>
              <button type="button" disabled={progBase < 8} onClick={() => inputDigit('4')} className={`${keyBase('num')} disabled:opacity-30`}>4</button>
              <button type="button" disabled={progBase < 8} onClick={() => inputDigit('5')} className={`${keyBase('num')} disabled:opacity-30`}>5</button>
              <button type="button" disabled={progBase < 8} onClick={() => inputDigit('6')} className={`${keyBase('num')} disabled:opacity-30`}>6</button>
              <button type="button" onClick={() => applyProgOp('*')} className={keyBase('op')}>×</button>

              <button type="button" disabled={progBase < 16} onClick={() => inputDigit('E')} className={`${keyBase('fn')} disabled:opacity-30`}>E</button>
              <button type="button" onClick={() => inputDigit('1')} className={keyBase('num')}>1</button>
              <button type="button" disabled={progBase < 8} onClick={() => inputDigit('2')} className={`${keyBase('num')} disabled:opacity-30`}>2</button>
              <button type="button" disabled={progBase < 8} onClick={() => inputDigit('3')} className={`${keyBase('num')} disabled:opacity-30`}>3</button>
              <button type="button" onClick={() => applyProgOp('-')} className={keyBase('op')}>−</button>

              <button type="button" disabled={progBase < 16} onClick={() => inputDigit('F')} className={`${keyBase('fn')} disabled:opacity-30`}>F</button>
              <button type="button" onClick={() => setProgVal(-progVal | 0)} className={keyBase('fn')}>±</button>
              <button type="button" onClick={() => inputDigit('0')} className={keyBase('num')}>0</button>
              <button type="button" onClick={evalProg} className={keyBase('eq')}>=</button>
              <button type="button" onClick={() => applyProgOp('+')} className={keyBase('op')}>+</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
