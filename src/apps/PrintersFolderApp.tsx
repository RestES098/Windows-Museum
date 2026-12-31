/**
 * Phase 5F-2A: Authentic 1995/1998 `Printers` Folder & Live Print Queue
 * - `HP LaserJet 4` (Default), `Canon Bubble-Jet BJC-4200` & interactive 3-step `Add Printer Wizard`
 * - Live Print Queue with `Print Test Page` (plays `playPrinterFeed()`, saves real spool log
 *   `Printer_Test_Page_Log.txt` to `C:\Documents`, opens authentic 1998 Windows Test Page preview!)
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useRef, useState } from 'react';
import { playPrinterFeed } from '../audio/retroBootAudio';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowDragResize } from '../system/windowStackStore';
import { createFile as vfsCreateFile } from '../system/vfsStore';

export const PRINTERS_OPEN_EVENT = 'wes:open-printers-folder';

export function openPrintersFolder(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(PRINTERS_OPEN_EVENT));
}

interface PrinterDef {
  id: string;
  name: string;
  port: string;
  driver: string;
  isDefault: boolean;
  kind: 'laser' | 'inkjet' | 'dotmatrix';
}

interface PrintJob {
  id: string;
  docName: string;
  status: 'Spooling' | 'Printing' | 'Paused' | 'Completed';
  pages: string;
  sizeKb: number;
  submitted: string;
}

const INITIAL_PRINTERS: PrinterDef[] = [
  {
    id: 'hp-lj4',
    name: 'HP LaserJet 4',
    port: 'LPT1:',
    driver: 'HPPCL5MS.DRV',
    isDefault: true,
    kind: 'laser',
  },
  {
    id: 'canon-bjc4200',
    name: 'Canon Bubble-Jet BJC-4200',
    port: 'LPT2:',
    driver: 'UNIDRV.DLL',
    isDefault: false,
    kind: 'inkjet',
  },
];

const PrinterIconSVG: React.FC<{ kind: PrinterDef['kind']; isDefault?: boolean; size?: number }> = ({
  kind,
  isDefault,
  size = 38,
}) => (
  <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" className="shrink-0">
    {/* Paper sheet top */}
    <rect x="10" y="3" width="16" height="10" fill="#FFFFFF" stroke="#404040" strokeWidth="1.2" />
    <line x1="12" y1="6" x2="23" y2="6" stroke="#94A3B8" strokeWidth="1" />
    <line x1="12" y1="8.5" x2="21" y2="8.5" stroke="#94A3B8" strokeWidth="1" />
    {/* Printer body */}
    <rect
      x="4"
      y="12"
      width="28"
      height="13"
      rx="2"
      fill={kind === 'laser' ? '#D4D0C8' : kind === 'inkjet' ? '#E2E8F0' : '#CBD5E1'}
      stroke="#1F2937"
      strokeWidth="1.4"
    />
    <rect x="7" y="15" width="22" height="3" fill={kind === 'inkjet' ? '#0284C7' : '#334155'} />
    <circle cx="27" cy="21" r="1.5" fill="#22C55E" />
    {/* Output tray paper */}
    <rect x="10" y="23" width="16" height="8" fill="#FFFFFF" stroke="#404040" strokeWidth="1.2" />
    <line x1="12" y1="26" x2="22" y2="26" stroke="#475569" strokeWidth="1" />
    {isDefault && (
      <g>
        <circle cx="29" cy="8" r="5" fill="#000080" stroke="#FFFFFF" strokeWidth="1" />
        <path d="M26.5 8 L28.2 9.8 L31.6 6.2" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
      </g>
    )}
  </svg>
);

const AddPrinterSVG: React.FC<{ size?: number }> = ({ size = 38 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" className="shrink-0">
    <rect x="4" y="13" width="24" height="12" rx="2" fill="#D4D0C8" stroke="#404040" strokeWidth="1.3" />
    <rect x="9" y="6" width="14" height="8" fill="#FFFFFF" stroke="#404040" strokeWidth="1.2" />
    <circle cx="27" cy="24" r="7" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.3" />
    <path d="M27 20.5v7M23.5 24h7" stroke="#FFFFFF" strokeWidth="2" />
  </svg>
);

export const PrintersFolderApp: React.FC = () => {
  const [open, setOpen] = useState(false);
  const win = useWindowDragResize({
    open,
    defaultWidth: 560,
    defaultHeight: 410,
    minWidth: 360,
    minHeight: 280,
  });
  const [printers, setPrinters] = useState<PrinterDef[]>(INITIAL_PRINTERS);
  const [selectedId, setSelectedId] = useState<string>('hp-lj4');
  const [queuePrinterId, setQueuePrinterId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Record<string, PrintJob[]>>({});
  const [paused, setPaused] = useState(false);
  const [wizardStep, setWizardStep] = useState<0 | 1 | 2 | 3>(0);
  const [wizName, setWizName] = useState('Epson FX-80 Dot Matrix');
  const [wizPort, setWizPort] = useState('LPT1:');
  const [testPagePrinter, setTestPagePrinter] = useState<PrinterDef | null>(null);
  const timerRefs = useRef<number[]>([]);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(PRINTERS_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener(PRINTERS_OPEN_EVENT, onOpen);
      timerRefs.current.forEach((id) => window.clearTimeout(id));
      timerRefs.current = [];
    };
  }, [win.bringToFront]);

  if (!open) return null;

  const activePrinter = printers.find((p) => p.id === queuePrinterId) ?? null;
  const activeJobs = activePrinter ? jobs[activePrinter.id] ?? [] : [];

  const handlePrintTestPage = (printer: PrinterDef) => {
    playPrinterFeed();
    const jobId = `job-${Date.now()}`;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const newJob: PrintJob = {
      id: jobId,
      docName: 'Test Page',
      status: paused ? 'Paused' : 'Spooling',
      pages: '0 / 1',
      sizeKb: 24,
      submitted: timeStr,
    };
    setJobs((prev) => ({ ...prev, [printer.id]: [newJob, ...(prev[printer.id] ?? [])] }));

    if (!paused) {
      const t1 = window.setTimeout(() => {
        setJobs((prev) => ({
          ...prev,
          [printer.id]: (prev[printer.id] ?? []).map((j) =>
            j.id === jobId ? { ...j, status: 'Printing', pages: '1 / 1' } : j,
          ),
        }));
      }, 450);
      const t2 = window.setTimeout(() => {
        setJobs((prev) => ({
          ...prev,
          [printer.id]: (prev[printer.id] ?? []).map((j) =>
            j.id === jobId ? { ...j, status: 'Completed', pages: '1 / 1' } : j,
          ),
        }));
        vfsCreateFile(
          VFS_IDS.documents,
          'Printer_Test_Page_Log.txt',
          [
            'Windows Printer Test Page Log',
            '=============================',
            `Printer: ${printer.name}`,
            `Port: ${printer.port}`,
            `Driver: ${printer.driver}`,
            `Timestamp: ${new Date().toISOString()}`,
            'Status: Completed (Page 1 of 1)',
            'Windows Museum · Collector\'s Edition',
          ].join('\r\n'),
          'text',
        );
        setTestPagePrinter(printer);
      }, 1250);
      timerRefs.current.push(t1, t2);
    }
  };

  const finishWizard = () => {
    const clean = wizName.trim() || 'Epson FX-80 Dot Matrix';
    const next: PrinterDef = {
      id: `p-${Date.now()}`,
      name: clean,
      port: wizPort,
      driver: 'EPSON9.DRV',
      isDefault: false,
      kind: 'dotmatrix',
    };
    setPrinters((prev) => [...prev, next]);
    setSelectedId(next.id);
    setWizardStep(0);
  };

  return (
    <div
      data-testid="printers-folder-window"
      onPointerDown={win.bringToFront}
      className="flex flex-col bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] text-[11px] select-none overflow-hidden"
      style={{ ...win.windowStyle, fontFamily: '"MS Sans Serif", Tahoma, sans-serif' }}
    >
      <style>{''}</style>
      {/* Titlebar */}
      <div
        onPointerDown={win.startDrag}
        className="h-6 px-2 flex items-center justify-between text-white font-bold shrink-0 cursor-move"
        style={{ background: 'linear-gradient(90deg, #000080 0%, #1084D0 100%)' }}
      >
          <span className="truncate">
            {activePrinter ? `${activePrinter.name} — Print Queue` : 'Printers'}
          </span>
          <div className="flex items-center gap-1">
            {activePrinter && (
              <button
                type="button"
                onClick={() => setQueuePrinterId(null)}
                className="px-1.5 h-4 bg-[#C0C0C0] text-black border border-black text-[10px] leading-none cursor-pointer"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[10px] leading-none flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              x
            </button>
          </div>
        </div>

        {/* Folder View */}
        {!activePrinter ? (
          <div className="flex-1 min-h-0 flex flex-col bg-white border-2 border-inset border-[#808080] m-1.5 overflow-auto p-4">
            <div className="text-[11px] text-neutral-600 mb-3">
              Double-click a printer to open its queue or print a test page.
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 content-start">
              <button
                type="button"
                onClick={() => setSelectedId('add')}
                onDoubleClick={() => setWizardStep(1)}
                className={`flex flex-col items-center gap-1.5 p-2.5 cursor-pointer ${
                  selectedId === 'add' ? 'bg-[#000080] text-white outline-1 outline-dotted outline-white' : 'hover:bg-neutral-100'
                }`}
              >
                <AddPrinterSVG size={40} />
                <span className="text-center leading-tight">Add Printer</span>
              </button>

              {printers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  onDoubleClick={() => setQueuePrinterId(p.id)}
                  className={`flex flex-col items-center gap-1.5 p-2.5 cursor-pointer ${
                    selectedId === p.id ? 'bg-[#000080] text-white outline-1 outline-dotted outline-white' : 'hover:bg-neutral-100'
                  }`}
                >
                  <PrinterIconSVG kind={p.kind} isDefault={p.isDefault} size={40} />
                  <span className="text-center leading-tight">{p.name}</span>
                  <span className={`text-[9.5px] ${selectedId === p.id ? 'text-sky-200' : 'text-neutral-500'}`}>
                    {p.port} {p.isDefault ? '(Default)' : ''}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-auto pt-4 flex items-center justify-between border-t border-neutral-200">
              <span className="text-neutral-600">{printers.length} printer(s) installed</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                >
                  Add Printer...
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const p = printers.find((x) => x.id === selectedId);
                    if (p) setQueuePrinterId(p.id);
                    else if (selectedId === 'add') setWizardStep(1);
                  }}
                  className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
                >
                  Open Queue
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Live Print Queue View */
          <div className="flex-1 min-h-0 flex flex-col m-1.5 gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1 bg-[#DFDCD0] border border-[#808080]">
              <div className="flex items-center gap-2">
                <PrinterIconSVG kind={activePrinter.kind} isDefault={activePrinter.isDefault} size={24} />
                <div>
                  <div className="font-bold">{activePrinter.name}</div>
                  <div className="text-[9.5px] text-neutral-700">
                    Port: {activePrinter.port} | Driver: {activePrinter.driver}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="printer-test-page-btn"
                  onClick={() => handlePrintTestPage(activePrinter)}
                  className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
                >
                  Print Test Page
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((v) => !v)}
                  className="px-2 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                >
                  {paused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => setJobs((prev) => ({ ...prev, [activePrinter.id]: [] }))}
                  className="px-2 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                >
                  Purge
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto bg-white border-2 border-inset border-[#808080]">
              <table className="w-full text-left border-collapse text-[10.5px]">
                <thead className="bg-[#C0C0C0] border-b border-[#808080] sticky top-0">
                  <tr>
                    <th className="px-2 py-1">Document Name</th>
                    <th className="px-2 py-1">Status</th>
                    <th className="px-2 py-1">Pages</th>
                    <th className="px-2 py-1">Size</th>
                    <th className="px-2 py-1">Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {activeJobs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-center text-neutral-500">
                        No documents in queue. Click &quot;Print Test Page&quot; to test this printer.
                      </td>
                    </tr>
                  ) : (
                    activeJobs.map((j) => (
                      <tr key={j.id} className="border-b border-neutral-200">
                        <td className="px-2 py-1 font-semibold">{j.docName}</td>
                        <td className="px-2 py-1">{j.status}</td>
                        <td className="px-2 py-1 tabular-nums">{j.pages}</td>
                        <td className="px-2 py-1 tabular-nums">{j.sizeKb} KB</td>
                        <td className="px-2 py-1 tabular-nums">{j.submitted}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="text-[10px] text-neutral-700 px-1 flex justify-between">
              <span>{activeJobs.length} document(s) in queue</span>
              <span>{paused ? 'Printer Paused' : 'Ready'}</span>
            </div>
          </div>
        )}

      {/* Add Printer Wizard */}
      {wizardStep > 0 && (
        <div
          className="fixed inset-0 bg-black/35 flex items-center justify-center p-2 pointer-events-auto"
          style={{ zIndex: win.zIndex + 2 }}
        >
          <div className="w-[390px] max-w-[94vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-2xl text-[11px]">
            <div className="h-6 px-2 bg-[#000080] text-white font-bold flex items-center justify-between">
              <span>Add Printer Wizard — Step {wizardStep} of 3</span>
              <button type="button" onClick={() => setWizardStep(0)} className="w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[10px] leading-none cursor-pointer">x</button>
            </div>
            <div className="p-4 space-y-3">
              {wizardStep === 1 && (
                <div className="space-y-2">
                  <div className="font-bold">Welcome to the Add Printer Wizard</div>
                  <p>Install a local printer connected to your computer port.</p>
                </div>
              )}
              {wizardStep === 2 && (
                <div className="space-y-2">
                  <label className="block space-y-1">
                    <span className="font-bold">Printer name:</span>
                    <input
                      type="text"
                      value={wizName}
                      onChange={(e) => setWizName(e.target.value)}
                      className="w-full px-2 py-1 bg-white border-2 border-inset border-[#808080] outline-none select-text"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-bold">Available port:</span>
                    <select
                      value={wizPort}
                      onChange={(e) => setWizPort(e.target.value)}
                      className="w-full px-2 py-1 bg-white border-2 border-inset border-[#808080] outline-none"
                    >
                      <option value="LPT1:">LPT1: (Printer Port)</option>
                      <option value="LPT2:">LPT2: (Secondary Parallel)</option>
                      <option value="COM1:">COM1: (Serial Port)</option>
                    </select>
                  </label>
                </div>
              )}
              {wizardStep === 3 && (
                <div className="space-y-2">
                  <div className="font-bold">Ready to install</div>
                  <div className="bg-white border border-neutral-500 p-2 font-mono text-[10.5px]">
                    <div>Model: {wizName}</div>
                    <div>Port: {wizPort}</div>
                    <div>Driver: EPSON9.DRV</div>
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t border-white">
                {wizardStep > 1 && (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => (s - 1) as 1 | 2)}
                    className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                  >
                    &lt; Back
                  </button>
                )}
                {wizardStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => (s + 1) as 2 | 3)}
                    className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
                  >
                    Next &gt;
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={finishWizard}
                    className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
                  >
                    Finish
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Authentic 1998 Windows Printer Test Page Preview */}
      {testPagePrinter && (
        <div
          data-testid="printer-test-page-modal"
          className="fixed inset-0 bg-black/45 flex items-center justify-center p-3 pointer-events-auto"
          style={{ zIndex: win.zIndex + 4 }}
        >
          <div className="w-[410px] max-w-[95vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-2xl text-[11px]">
            <div className="h-6 px-2 bg-[#000080] text-white font-bold flex items-center justify-between">
              <span>{testPagePrinter.name} — Test Page</span>
              <button type="button" onClick={() => setTestPagePrinter(null)} className="w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[10px] leading-none cursor-pointer">x</button>
            </div>
            <div className="p-3 space-y-3">
              <div className="bg-white border-2 border-neutral-600 p-4 font-serif space-y-2 shadow-inner">
                <div className="flex items-center gap-3 border-b-2 border-black pb-2">
                  <svg width="34" height="28" viewBox="0 0 64 52" aria-hidden="true">
                    <path d="M8 12 Q20 6 32 11 L30 25 Q18 20 6 25 Z" fill="#F25022" />
                    <path d="M34 11 Q46 16 56 10 L54 24 Q44 30 32 25 Z" fill="#7FBA00" />
                    <path d="M6 27 Q18 22 30 27 L28 41 Q16 36 4 41 Z" fill="#00A4EF" />
                    <path d="M32 27 Q44 32 54 26 L52 40 Q42 46 30 41 Z" fill="#FFB900" />
                  </svg>
                  <div>
                    <div className="text-base font-bold leading-tight">Windows Printer Test Page</div>
                    <div className="text-[10px] text-neutral-600 font-sans">Windows Museum · Collector's Edition</div>
                  </div>
                </div>
                <p className="text-[10.5px] leading-snug font-sans">
                  Congratulations! If you can read this information, you have correctly installed your{' '}
                  <strong>{testPagePrinter.name}</strong>.
                </p>
                <div className="text-[10px] font-mono bg-neutral-100 border border-neutral-300 p-2 space-y-0.5">
                  <div>Printer name: {testPagePrinter.name}</div>
                  <div>Port: {testPagePrinter.port}</div>
                  <div>Driver: {testPagePrinter.driver}</div>
                  <div>Spool log saved: C:\Documents\Printer_Test_Page_Log.txt</div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span>Did your test page print correctly?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTestPagePrinter(null)}
                    className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestPagePrinter(null)}
                    className="px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                  >
                    No
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
