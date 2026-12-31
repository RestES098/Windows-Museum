/**
 * Phase 5F-2B-Ultra: Real Live Windows Event Viewer (eventvwr.msc)
 * - Era-faithful Win XP MMC 2.0 (classic gray) vs Win Vista/7 MMC 3.0 (Aero 3-pane).
 * - Live reactive feed from osEventLogStore.ts (Summary, Application, Security, System).
 * - Level filter pills, search box, General | Details (XML) bottom inspector.
 * - Clear Log + Export Log (.CSV) directly into C:\Documents in Shared VFS!
 * - Zero Unicode emojis or dingbats — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import {
  clearOsEventLog,
  useOsEventLog,
  type OsEventEntry,
  type OsEventLevel,
  type OsEventLogChannel,
} from '../system/osEventLogStore';
import { createFile as vfsCreateFile } from '../system/vfsStore';

export const EVENT_VIEWER_OPEN_EVENT = 'wes:open-event-viewer';

export function openEventViewer(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(EVENT_VIEWER_OPEN_EVENT));
}

const LevelIconSvg: React.FC<{ level: OsEventLevel; size?: number }> = ({ level, size = 14 }) => {
  if (level === 'Error' || level === 'AuditFailure') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
        <circle cx="8" cy="8" r="6.8" fill={level === 'Error' ? '#DC2626' : '#B45309'} />
        <path d="M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (level === 'Warning') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
        <polygon points="8,1.5 15,14 1,14" fill="#FACC15" stroke="#854D0E" strokeWidth="1" />
        <rect x="7.2" y="5.5" width="1.6" height="4.8" rx="0.6" fill="#1C1917" />
        <circle cx="8" cy="12" r="0.95" fill="#1C1917" />
      </svg>
    );
  }
  if (level === 'AuditSuccess') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
        <circle cx="8" cy="8" r="6.8" fill="#16A34A" />
        <path d="M4.8 8.3l2.2 2.2 4.3-4.6" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="8" r="6.8" fill="#2563EB" />
      <circle cx="8" cy="4.6" r="1" fill="#FFFFFF" />
      <rect x="7.1" y="6.8" width="1.8" height="4.8" rx="0.6" fill="#FFFFFF" />
    </svg>
  );
};

function buildEventXml(ev: OsEventEntry): string {
  const iso = new Date(ev.timestamp).toISOString();
  const levelNum =
    ev.level === 'Error' ? 2 : ev.level === 'Warning' ? 3 : 4;
  return `<Event xmlns="http://schemas.microsoft.com/win/2004/08/events/event">
  <System>
    <Provider Name="${ev.source}" />
    <EventID>${ev.eventId}</EventID>
    <Level>${levelNum}</Level>
    <Channel>${ev.log}</Channel>
    <TimeCreated SystemTime="${iso}" />
    <Computer>RETRO-PC</Computer>
  </System>
  <EventData>
    <Data Name="Message">${ev.message.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</Data>
    <Data Name="Details">${(ev.details ?? '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</Data>
  </EventData>
</Event>`;
}

export const EventViewerApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const events = useOsEventLog();
  const isFa = lang === 'fa';

  const [open, setOpen] = useState(false);
  const win = useWindowDragResize({
    open,
    defaultWidth: 860,
    defaultHeight: 560,
    minWidth: 420,
    minHeight: 320,
  });
  const [channel, setChannel] = useState<'Summary' | OsEventLogChannel>('Summary');
  const [levelFilter, setLevelFilter] = useState<'All' | 'Information' | 'Warning' | 'Error' | 'Audit'>('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'general' | 'xml'>('general');

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setChannel(era === 'xp' ? 'Application' : 'Summary');
      win.bringToFront();
    };
    window.addEventListener(EVENT_VIEWER_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(EVENT_VIEWER_OPEN_EVENT, onOpen);
  }, [era]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (channel !== 'Summary' && ev.log !== channel) return false;
      if (levelFilter === 'Audit' && ev.level !== 'AuditSuccess' && ev.level !== 'AuditFailure') return false;
      if (
        levelFilter !== 'All' &&
        levelFilter !== 'Audit' &&
        ev.level !== levelFilter
      ) {
        return false;
      }
      if (
        q &&
        !`${ev.eventId} ${ev.source} ${ev.message} ${ev.log}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [events, channel, levelFilter, query]);

  const counts = useMemo(() => {
    const app = events.filter((e) => e.log === 'Application').length;
    const sec = events.filter((e) => e.log === 'Security').length;
    const sys = events.filter((e) => e.log === 'System').length;
    const warnErr = events.filter((e) => e.level === 'Warning' || e.level === 'Error' || e.level === 'AuditFailure').length;
    return { app, sec, sys, warnErr };
  }, [events]);

  const selected = filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  if (!open || typeof document === 'undefined') return null;

  const isXp = era === 'xp';
  const isVista = era === 'vista';

  const handleExportCsv = () => {
    const header = 'Timestamp,Channel,Level,EventID,Source,Message';
    const rows = filtered.map((ev) => {
      const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
      return [
        esc(new Date(ev.timestamp).toISOString()),
        esc(ev.log),
        esc(ev.level),
        ev.eventId,
        esc(ev.source),
        esc(ev.message),
      ].join(',');
    });
    const csv = [header, ...rows].join('\r\n');
    const fileName = `EventLog_${new Date().toISOString().slice(0, 10)}.csv`;
    vfsCreateFile(VFS_IDS.documents, fileName, csv, 'text');
    emitOsNotification({
      title: isFa ? 'لاگ رویدادها ذخیره شد' : 'Event Log Exported',
      body: isFa
        ? `فایل ${fileName} در C:\\Documents ذخیره شد.`
        : `Saved ${fileName} (${filtered.length} rows) to C:\\Documents.`,
      appName: 'Event Viewer',
      iconKind: 'system',
    });
  };

  const titlebarBg = isXp
    ? 'linear-gradient(180deg, #0997FF 0%, #0053EE 45%, #003DD7 100%)'
    : isVista
      ? 'linear-gradient(180deg, #0F5C52 0%, #07332D 100%)'
      : 'linear-gradient(180deg, #38BDF8 0%, #0284C7 60%, #0369A1 100%)';

  const modal = (
    <div
      data-testid="event-viewer-modal"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={win.bringToFront}
      style={{
        ...win.windowStyle,
        fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : isXp ? 'Tahoma, sans-serif' : '"Segoe UI", Tahoma, sans-serif',
      }}
      className={`flex flex-col overflow-hidden shadow-2xl border-2 text-xs select-none ${
        isXp
          ? 'rounded-t-lg border-[#0054E3] bg-[#ECE9D8] text-black'
          : 'rounded-lg border-white/75 bg-[#F8FAFC] text-slate-900'
      }`}
    >
      {/* Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="h-8 px-3 flex items-center justify-between text-white font-bold shrink-0 cursor-move"
        style={{ background: titlebarBg }}
      >
          <span className="truncate">
            {isXp ? 'Event Viewer (MMC 2.0)' : isVista ? 'Windows Vista Event Viewer (MMC 3.0)' : 'Windows 7 Event Viewer (eventvwr.msc)'}
          </span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpen(false)}
            className="w-6 h-5 rounded-sm bg-rose-600/90 hover:bg-rose-500 text-white font-bold cursor-pointer flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Action Toolbar */}
        <div className={`px-3 py-1.5 flex flex-wrap items-center gap-2 border-b shrink-0 ${isXp ? 'bg-[#F1EFE2] border-[#ACA899]' : 'bg-white border-slate-200'}`}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isFa ? 'جستجوی Event ID یا منبع...' : 'Search Event ID, source, text...'}
            className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px] w-48 outline-none select-text"
          />
          <div className="flex flex-wrap items-center gap-1">
            {(['All', 'Information', 'Warning', 'Error', 'Audit'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2 py-0.5 rounded border text-[10.5px] cursor-pointer ${
                  levelFilter === lvl
                    ? isVista
                      ? 'bg-[#0F5C52] text-white border-[#0F5C52] font-semibold'
                      : 'bg-[#0066CC] text-white border-[#0066CC] font-semibold'
                    : 'bg-white border-slate-300 hover:bg-slate-100'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
          <div className="ms-auto flex items-center gap-1.5">
            <button
              type="button"
              data-testid="eventvwr-export-csv-btn"
              onClick={handleExportCsv}
              className="px-2.5 py-1 rounded border border-sky-600 bg-sky-50 hover:bg-sky-100 text-sky-900 font-semibold text-[11px] cursor-pointer"
            >
              {isFa ? 'خروجی CSV به Documents' : 'Export .CSV'}
            </button>
            <button
              type="button"
              data-testid="eventvwr-clear-btn"
              onClick={clearOsEventLog}
              className="px-2.5 py-1 rounded border border-slate-400 bg-white hover:bg-rose-50 hover:border-rose-400 text-[11px] cursor-pointer"
            >
              {isFa ? 'پاکسازی لاگ' : 'Clear Log'}
            </button>
          </div>
        </div>

        {/* 3-Pane Body */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          {/* Left Console Tree */}
          <aside className={`w-full sm:w-44 shrink-0 border-b sm:border-b-0 sm:border-e p-2 space-y-1 overflow-y-auto ${isXp ? 'bg-white border-[#ACA899]' : 'bg-[#EEF4FA] border-slate-200'}`}>
            {!isXp && (
              <button
                type="button"
                onClick={() => setChannel('Summary')}
                className={`w-full text-start px-2 py-1 rounded flex items-center justify-between cursor-pointer ${
                  channel === 'Summary' ? 'bg-[#0066CC] text-white font-semibold' : 'hover:bg-white'
                }`}
              >
                <span>Summary</span>
                <span className="text-[10px] opacity-80">{events.length}</span>
              </button>
            )}
            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500 px-2 pt-1">
              Windows Logs
            </div>
            {(
              [
                ['Application', counts.app],
                ['Security', counts.sec],
                ['System', counts.sys],
              ] as const
            ).map(([ch, cnt]) => (
              <button
                key={ch}
                type="button"
                data-testid={`eventvwr-ch-${ch.toLowerCase()}`}
                onClick={() => setChannel(ch)}
                className={`w-full text-start px-2 py-1 rounded flex items-center justify-between cursor-pointer ${
                  channel === ch ? 'bg-[#316AC5] text-white font-semibold' : 'hover:bg-white'
                }`}
              >
                <span>{ch}</span>
                <span className="text-[10px] opacity-80">{cnt}</span>
              </button>
            ))}
          </aside>

          {/* Right Table + Inspector Split */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-white">
            {channel === 'Summary' && !isXp ? (
              <div className="p-4 space-y-3 overflow-y-auto flex-1">
                <div className="font-bold text-sm text-slate-800">Summary of Administrative Events</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Total Events', val: events.length, cls: 'border-sky-200 bg-sky-50 text-sky-900' },
                    { label: 'Security Audits', val: counts.sec, cls: 'border-emerald-200 bg-emerald-50 text-emerald-900' },
                    { label: 'Application Logs', val: counts.app, cls: 'border-indigo-200 bg-indigo-50 text-indigo-900' },
                    { label: 'Warnings / Failures', val: counts.warnErr, cls: 'border-amber-200 bg-amber-50 text-amber-900' },
                  ].map((c) => (
                    <div key={c.label} className={`p-3 rounded-lg border ${c.cls}`}>
                      <div className="text-[10px] opacity-80">{c.label}</div>
                      <div className="text-xl font-bold mt-0.5">{c.val}</div>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-slate-600">
                  Recent Live Events (click any channel on the left to inspect all rows or export CSV):
                </div>
                <div className="border border-slate-200 rounded divide-y divide-slate-100">
                  {filtered.slice(0, 8).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(ev.id);
                        setChannel(ev.log);
                      }}
                      className="w-full px-3 py-2 flex items-center gap-2 text-start hover:bg-sky-50 cursor-pointer"
                    >
                      <LevelIconSvg level={ev.level} size={13} />
                      <span className="font-mono text-[10px] text-slate-500 w-10 shrink-0">{ev.eventId}</span>
                      <span className="font-semibold truncate w-32 shrink-0">{ev.source}</span>
                      <span className="truncate text-slate-600 flex-1">{ev.message}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1 min-h-0 overflow-auto">
                  <table className="w-full text-[11px] border-collapse">
                    <thead className={`sticky top-0 text-start ${isXp ? 'bg-[#ECE9D8] border-b border-[#ACA899]' : 'bg-slate-100 border-b border-slate-200'}`}>
                      <tr>
                        <th className="py-1 px-2 text-start font-semibold">Level</th>
                        <th className="py-1 px-2 text-start font-semibold">Date &amp; Time</th>
                        <th className="py-1 px-2 text-start font-semibold">Source</th>
                        <th className="py-1 px-2 text-start font-semibold">Event ID</th>
                        <th className="py-1 px-2 text-start font-semibold">Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((ev) => {
                        const active = selected?.id === ev.id;
                        return (
                          <tr
                            key={ev.id}
                            onClick={() => setSelectedId(ev.id)}
                            className={`border-b border-slate-100 cursor-pointer ${
                              active ? 'bg-[#316AC5] text-white' : 'hover:bg-sky-50'
                            }`}
                          >
                            <td className="py-1 px-2 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1">
                                <LevelIconSvg level={ev.level} size={12} />
                                <span>{ev.level === 'AuditSuccess' ? 'Audit OK' : ev.level === 'AuditFailure' ? 'Audit Fail' : ev.level}</span>
                              </span>
                            </td>
                            <td className="py-1 px-2 whitespace-nowrap font-mono text-[10px]">
                              {new Date(ev.timestamp).toLocaleTimeString()}
                            </td>
                            <td className="py-1 px-2 truncate max-w-[140px]">{ev.source}</td>
                            <td className="py-1 px-2 font-mono">{ev.eventId}</td>
                            <td className="py-1 px-2 truncate max-w-[260px]">{ev.message}</td>
                          </tr>
                        );
                      })}
                      {filtered.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400">
                            No matching events found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Bottom Inspector Pane: General | Details (XML) */}
                <div className={`h-40 shrink-0 border-t flex flex-col ${isXp ? 'border-[#ACA899] bg-[#ECE9D8]' : 'border-slate-300 bg-slate-50'}`}>
                  <div className="px-2 pt-1 flex items-center gap-1 border-b border-slate-300">
                    <button
                      type="button"
                      onClick={() => setDetailTab('general')}
                      className={`px-3 py-1 rounded-t text-[11px] font-semibold cursor-pointer ${detailTab === 'general' ? 'bg-white border border-b-0 border-slate-300 -mb-px' : 'opacity-70 hover:opacity-100'}`}
                    >
                      General
                    </button>
                    <button
                      type="button"
                      data-testid="eventvwr-xml-tab"
                      onClick={() => setDetailTab('xml')}
                      className={`px-3 py-1 rounded-t text-[11px] font-semibold cursor-pointer ${detailTab === 'xml' ? 'bg-white border border-b-0 border-slate-300 -mb-px' : 'opacity-70 hover:opacity-100'}`}
                    >
                      Details (XML)
                    </button>
                  </div>
                  <div className="flex-1 p-2.5 overflow-auto bg-white text-[11px] select-text">
                    {!selected ? (
                      <div className="text-slate-400">Select an event row to inspect.</div>
                    ) : detailTab === 'general' ? (
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-900">{selected.message}</div>
                        {selected.details && <div className="text-slate-600">{selected.details}</div>}
                        <div className="pt-1 flex flex-wrap gap-3 text-[10px] font-mono text-slate-500">
                          <span>Log: {selected.log}</span>
                          <span>Event ID: {selected.eventId}</span>
                          <span>Source: {selected.source}</span>
                          <span>Time: {new Date(selected.timestamp).toLocaleString()}</span>
                        </div>
                      </div>
                    ) : (
                      <pre className="font-mono text-[10px] leading-snug text-slate-800 whitespace-pre-wrap">
                        {buildEventXml(selected)}
                      </pre>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} />}
    </div>
  );

  return createPortal(modal, document.body);
};
