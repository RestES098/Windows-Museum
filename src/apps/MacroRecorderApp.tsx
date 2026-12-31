/**
 * Phase 5G-2A: Authentic `Macro Recorder` (`RECORDER.EXE` — Windows 3.1)
 * - Record, inspect, save (.REC to Shared VFS), load, and replay virtual museum macros
 * - Pre-built demos: `1992 Morning Routine`, `Quick Audio & Clock Check`
 * - Speed (`Fast` / `Recorded`), Continuous Loop + Stop button, live step highlighter
 * - Complete timeout cleanup on close/unmount
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { claimTopZIndex } from '../system/windowStackStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import {
  createFile as vfsCreateFile,
  readFile as vfsReadFile,
  useVfs,
} from '../system/vfsStore';
import { openCalendar1985 } from './Calendar1985App';
import { openRetroClock } from './RetroClockApp';

export const MACRO_RECORDER_OPEN_EVENT = 'wes:open-macro-recorder';

export function openMacroRecorder(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MACRO_RECORDER_OPEN_EVENT));
}

type MacroActionId =
  | 'beep_tada'
  | 'open_clock'
  | 'open_calendar'
  | 'open_notepad'
  | 'open_control'
  | 'open_calc'
  | 'type_demo_note'
  | 'wait_600';

interface MacroStep {
  id: string;
  action: MacroActionId;
  delayMs: number;
}

interface MacroDef {
  id: string;
  name: string;
  shortcut: string;
  steps: MacroStep[];
}

const ACTION_META: Record<MacroActionId, { labelEn: string; labelFa: string }> = {
  beep_tada: { labelEn: 'Beep TADA!', labelFa: 'پخش صدای TADA!' },
  open_clock: { labelEn: 'Open Clock', labelFa: 'باز کردن ساعت' },
  open_calendar: { labelEn: 'Open Calendar', labelFa: 'باز کردن تقویم' },
  open_notepad: { labelEn: 'Open Notepad', labelFa: 'باز کردن Notepad' },
  open_control: { labelEn: 'Open Control Panel', labelFa: 'باز کردن کنترل پنل' },
  open_calc: { labelEn: 'Open Calculator', labelFa: 'باز کردن ماشین‌حساب' },
  type_demo_note: { labelEn: 'Type Demo Note (VFS)', labelFa: 'نوشتن یادداشت نمونه در VFS' },
  wait_600: { labelEn: 'Wait 600ms', labelFa: 'مکث ۶۰۰ میلی‌ثانیه' },
};

const BUILTIN_MACROS: MacroDef[] = [
  {
    id: 'm-1992-morning',
    name: '1992 Morning Routine',
    shortcut: 'Ctrl+Shift+M',
    steps: [
      { id: 's1', action: 'beep_tada', delayMs: 200 },
      { id: 's2', action: 'open_clock', delayMs: 550 },
      { id: 's3', action: 'open_calendar', delayMs: 550 },
      { id: 's4', action: 'type_demo_note', delayMs: 600 },
    ],
  },
  {
    id: 'm-quick-audio',
    name: 'Quick Audio & Clock Check',
    shortcut: 'Ctrl+Shift+A',
    steps: [
      { id: 'q1', action: 'beep_tada', delayMs: 250 },
      { id: 'q2', action: 'wait_600', delayMs: 600 },
      { id: 'q3', action: 'open_clock', delayMs: 400 },
    ],
  },
];

function executeMacroAction(action: MacroActionId): void {
  const wm = useWindowManager.getState();
  switch (action) {
    case 'beep_tada':
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playStartupChime('3.1');
      break;
    case 'open_clock':
      openRetroClock();
      break;
    case 'open_calendar':
      openCalendar1985();
      break;
    case 'open_notepad':
      wm.open('notepad');
      break;
    case 'open_control':
      wm.open('controlpanel');
      break;
    case 'open_calc':
      wm.open('calculator');
      break;
    case 'type_demo_note': {
      const node = vfsCreateFile(
        VFS_IDS.documents,
        'Macro_Output.txt',
        `Windows 3.1 RECORDER.EXE Macro Output\nExecuted at: ${new Date().toLocaleTimeString()}\nStatus: OK\n`,
        'text',
      );
      wm.open('notepad', node ? { fileId: node.id } : undefined);
      break;
    }
    case 'wait_600':
      break;
  }
}

export const MacroRecorderApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const { nodes } = useVfs();

  const [open, setOpen] = useState(false);
  const [zIndex, setZIndex] = useState<number>(() => claimTopZIndex());
  const [pos, setPos] = useState({ x: 126, y: 98 });
  const [macros, setMacros] = useState<MacroDef[]>(BUILTIN_MACROS);
  const [activeId, setActiveId] = useState<string>(BUILTIN_MACROS[0].id);
  const [recording, setRecording] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(-1);
  const [speed, setSpeed] = useState<'fast' | 'recorded'>('recorded');
  const [loop, setLoop] = useState(false);
  const [status, setStatus] = useState('');
  const [openMenu, setOpenMenu] = useState<'file' | 'macro' | 'options' | null>(null);

  const lastRecTsRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const loopRef = useRef(loop);
  loopRef.current = loop;
  const playingRef = useRef(false);

  const stopPlayback = () => {
    playingRef.current = false;
    setPlaying(false);
    setActiveStepIdx(-1);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    const onOpen = () => {
      setZIndex(claimTopZIndex());
      setOpen(true);
      setOpenMenu(null);
    };
    window.addEventListener(MACRO_RECORDER_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener(MACRO_RECORDER_OPEN_EVENT, onOpen);
      stopPlayback();
    };
  }, []);

  const recFiles = useMemo(
    () =>
      Object.values(nodes ?? {}).filter(
        (n) => n && n.kind === 'file' && n.name.toLowerCase().endsWith('.rec'),
      ),
    [nodes],
  );

  if (!open) return null;

  const isWin1 = era === '1.0';
  const activeMacro = macros.find((m) => m.id === activeId) ?? macros[0];

  const startDrag = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = pos.x;
    const oy = pos.y;
    const onMove = (ev: PointerEvent) => {
      setPos({
        x: Math.max(4, Math.min(window.innerWidth - 280, ox + (ev.clientX - sx))),
        y: Math.max(24, Math.min(window.innerHeight - 160, oy + (ev.clientY - sy))),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startRecording = () => {
    stopPlayback();
    const id = `rec-${Date.now()}`;
    const newMacro: MacroDef = {
      id,
      name: `Custom Macro ${macros.length + 1}`,
      shortcut: `Ctrl+Shift+${macros.length + 1}`,
      steps: [],
    };
    setMacros((prev) => [newMacro, ...prev]);
    setActiveId(id);
    setRecording(true);
    lastRecTsRef.current = Date.now();
    setStatus(isFa ? 'در حال ضبط — روی دکمه‌های اکشن کلیک کنید' : 'Recording — click action buttons to capture steps');
    setOpenMenu(null);
  };

  const addActionStep = (action: MacroActionId) => {
    if (!activeMacro) return;
    const now = Date.now();
    const delay = recording
      ? Math.max(220, Math.min(1800, now - lastRecTsRef.current))
      : action === 'wait_600'
        ? 600
        : 450;
    lastRecTsRef.current = now;
    const step: MacroStep = { id: `st-${now}-${Math.random().toString(36).slice(2, 5)}`, action, delayMs: delay };
    setMacros((prev) =>
      prev.map((m) => (m.id === activeMacro.id ? { ...m, steps: [...m.steps, step] } : m)),
    );
    setStatus(`Added: ${ACTION_META[action].labelEn} (${delay}ms)`);
  };

  const runMacro = () => {
    if (!activeMacro || activeMacro.steps.length === 0) return;
    setRecording(false);
    stopPlayback();
    playingRef.current = true;
    setPlaying(true);

    const runStep = (idx: number) => {
      if (!playingRef.current) return;
      if (idx >= activeMacro.steps.length) {
        if (loopRef.current) {
          timerRef.current = window.setTimeout(() => runStep(0), 400);
        } else {
          stopPlayback();
          setStatus(isFa ? 'اجرای ماکرو پایان یافت' : `Completed "${activeMacro.name}"`);
        }
        return;
      }
      const step = activeMacro.steps[idx];
      setActiveStepIdx(idx);
      setStatus(`Step ${idx + 1}/${activeMacro.steps.length}: ${ACTION_META[step.action].labelEn}`);
      executeMacroAction(step.action);
      const waitMs = speed === 'fast' ? 180 : step.delayMs;
      timerRef.current = window.setTimeout(() => runStep(idx + 1), waitMs);
    };
    runStep(0);
    setOpenMenu(null);
  };

  const saveToVfs = () => {
    const fileName = `${activeMacro.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.rec`;
    const created = vfsCreateFile(VFS_IDS.documents, fileName, JSON.stringify(activeMacro, null, 2), 'text');
    if (created) {
      setStatus(`Saved C:\\Documents\\${created.name}`);
      emitOsNotification({
        title: isFa ? 'ماکرو ذخیره شد' : 'Macro Saved',
        body: `C:\\Documents\\${created.name}`,
        appName: 'RECORDER.EXE',
        iconKind: 'system',
      });
    }
    setOpenMenu(null);
  };

  const loadRecFile = (nodeId: string) => {
    const raw = vfsReadFile(nodeId);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as MacroDef;
      if (parsed && typeof parsed.name === 'string' && Array.isArray(parsed.steps)) {
        const id = `loaded-${Date.now()}`;
        setMacros((prev) => [{ ...parsed, id }, ...prev]);
        setActiveId(id);
        setStatus(`Loaded ${parsed.name}`);
      }
    } catch {
      setStatus('Invalid .REC file');
    }
  };

  return (
    <div
      data-testid="macro-recorder-app"
      className="fixed w-[500px] max-w-[96vw] flex flex-col select-none text-xs text-black bg-[#C0C0C0]"
      onPointerDown={() => setZIndex(claimTopZIndex())}
      style={{
        left: pos.x,
        top: Math.max(56, pos.y),
        maxHeight: '85dvh',
        zIndex,
        border: isWin1 ? '2px solid #000000' : '2px outset #FFFFFF',
        boxShadow: isWin1 ? '4px 4px 0 #000000' : '3px 3px 0 rgba(0,0,0,0.45)',
      }}
      onClick={() => openMenu && setOpenMenu(null)}
    >
      {/* Titlebar */}
      <div
        onPointerDown={startDrag}
        className="px-2 py-1 flex items-center justify-between text-white font-bold cursor-move shrink-0"
        style={{ background: '#000080' }}
      >
        <div className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="1.5" y="3" width="13" height="10" rx="1" fill="#334155" stroke="#000000" strokeWidth="1" />
            <circle cx="5.2" cy="8" r="2.2" fill="#E5E7EB" stroke="#000000" strokeWidth="0.8" />
            <circle cx="10.8" cy="8" r="2.2" fill="#E5E7EB" stroke="#000000" strokeWidth="0.8" />
            <rect x="4" y="11" width="8" height="1.5" fill={recording ? '#EF4444' : '#94A3B8'} />
          </svg>
          <span>{isFa ? 'ضبط‌کننده ماکرو (RECORDER.EXE)' : 'Recorder — Windows 3.1 Macro Studio'}</span>
        </div>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            stopPlayback();
            setOpen(false);
          }}
          className="px-1.5 bg-[#C0C0C0] text-black border border-black font-bold leading-tight cursor-pointer"
        >
          x
        </button>
      </div>

      {/* Menu Bar */}
      <div
        className="px-1.5 py-0.5 bg-[#E5E7EB] border-b border-black flex items-center gap-2 relative shrink-0 text-[11px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'file' ? null : 'file'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            File
          </button>
          {openMenu === 'file' && (
            <div className="absolute left-0 top-full w-40 bg-white border border-black shadow-md z-30 py-0.5">
              <button type="button" onClick={saveToVfs} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                Save (.REC) to VFS
              </button>
              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  setOpen(false);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Exit
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'macro' ? null : 'macro'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            Macro
          </button>
          {openMenu === 'macro' && (
            <div className="absolute left-0 top-full w-40 bg-white border border-black shadow-md z-30 py-0.5">
              <button type="button" onClick={runMacro} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                Run
              </button>
              <button type="button" onClick={startRecording} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                Record New...
              </button>
              <button
                type="button"
                onClick={() => {
                  setMacros((prev) => prev.map((m) => (m.id === activeMacro.id ? { ...m, steps: [] } : m)));
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Clear Steps
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'options' ? null : 'options'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            Options
          </button>
          {openMenu === 'options' && (
            <div className="absolute left-0 top-full w-44 bg-white border border-black shadow-md z-30 py-0.5">
              <button
                type="button"
                onClick={() => {
                  setSpeed(speed === 'fast' ? 'recorded' : 'fast');
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Speed: {speed === 'fast' ? 'Fast' : 'Recorded'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoop((v) => !v);
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Continuous Loop: {loop ? 'ON' : 'OFF'}
              </button>
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSpeed(speed === 'fast' ? 'recorded' : 'fast')}
            className="px-1.5 bg-[#D4D0C8] border border-black text-[10px] cursor-pointer"
          >
            {speed === 'fast' ? 'FAST' : 'REAL'}
          </button>
          <button
            type="button"
            onClick={() => setLoop((v) => !v)}
            className={`px-1.5 border border-black text-[10px] cursor-pointer ${loop ? 'bg-[#000080] text-white' : 'bg-[#D4D0C8]'}`}
          >
            LOOP
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="p-2 space-y-2 overflow-y-auto">
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={activeMacro.id}
            onChange={(e) => setActiveId(e.target.value)}
            className="flex-1 min-w-[160px] bg-white border border-black px-1.5 py-1 text-[11px]"
          >
            {macros.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.steps.length} steps)
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={recording ? () => setRecording(false) : startRecording}
            className={`px-2.5 py-1 border border-black font-bold cursor-pointer ${
              recording ? 'bg-[#DC2626] text-white' : 'bg-[#D4D0C8]'
            }`}
          >
            {recording ? 'Stop Rec' : 'Record'}
          </button>
          {playing ? (
            <button
              type="button"
              onClick={stopPlayback}
              className="px-3 py-1 bg-[#B91C1C] text-white border border-black font-bold cursor-pointer"
            >
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={runMacro}
              className="px-3 py-1 bg-[#000080] text-white border border-black font-bold cursor-pointer"
            >
              Run
            </button>
          )}
        </div>

        {/* Addable / Recordable Actions */}
        <div className="border border-black bg-[#E5E7EB] p-1.5 space-y-1">
          <div className="text-[10px] font-bold">
            {recording
              ? isFa ? 'در حال ضبط — روی اقدامات کلیک کنید:' : 'REC ACTIVE — click actions to record:'
              : isFa ? 'افزودن مرحله به ماکرو:' : 'Append Action Step:'}
          </div>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(ACTION_META) as MacroActionId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => addActionStep(id)}
                className="px-1.5 py-0.5 bg-white border border-black hover:bg-[#000080] hover:text-white text-[10px] cursor-pointer"
              >
                {isFa ? ACTION_META[id].labelFa : ACTION_META[id].labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Step List */}
        <div className="max-h-36 overflow-y-auto bg-white border-2 border-t-[#404040] border-l-[#404040] border-r-white border-b-white divide-y divide-slate-200 font-mono text-[10.5px]">
          {activeMacro.steps.length === 0 ? (
            <div className="p-3 text-center text-slate-500">
              {isFa ? 'هنوز هیچ مرحله‌ای ثبت نشده است.' : 'No macro steps recorded yet.'}
            </div>
          ) : (
            activeMacro.steps.map((st, idx) => (
              <div
                key={st.id}
                className={`px-2 py-1 flex items-center justify-between ${
                  activeStepIdx === idx ? 'bg-[#000080] text-white font-bold' : ''
                }`}
              >
                <span>
                  {idx + 1}. {isFa ? ACTION_META[st.action].labelFa : ACTION_META[st.action].labelEn}
                </span>
                <div className="flex items-center gap-2">
                  <span className="opacity-75">{st.delayMs}ms</span>
                  <button
                    type="button"
                    onClick={() =>
                      setMacros((prev) =>
                        prev.map((m) =>
                          m.id === activeMacro.id ? { ...m, steps: m.steps.filter((_, i) => i !== idx) } : m,
                        ),
                      )
                    }
                    className="px-1 border border-current text-[9px] cursor-pointer"
                  >
                    x
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {recFiles.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 text-[10px]">
            <span className="font-bold">VFS .REC:</span>
            {recFiles.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => loadRecFile(f.id)}
                className="px-1.5 py-0.5 bg-white border border-black hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                {f.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="px-2 py-0.5 bg-[#D4D0C8] border-t border-black flex items-center justify-between text-[10px] shrink-0">
        <span className="truncate">{status || (playing ? 'Playing...' : recording ? 'Recording...' : 'Ready')}</span>
        <span className="font-mono shrink-0">RECORDER.EXE</span>
      </div>
    </div>
  );
};
