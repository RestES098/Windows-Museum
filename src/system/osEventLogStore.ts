/**
 * Phase 5F-2B-Ultra: Persistent Reactive Windows Event Log Store
 * - Stored in localStorage ('win_sim_eventlog_v1'), ring buffer capped at 80 entries.
 * - Returns cached immutable array reference for useSyncExternalStore stability.
 */
import { useSyncExternalStore } from 'react';

export type OsEventLogChannel = 'Application' | 'Security' | 'System';

export type OsEventLevel =
  | 'Information'
  | 'Warning'
  | 'Error'
  | 'AuditSuccess'
  | 'AuditFailure';

export interface OsEventEntry {
  id: string;
  timestamp: number;
  log: OsEventLogChannel;
  level: OsEventLevel;
  eventId: number;
  source: string;
  message: string;
  details?: string;
  era?: string;
}

const STORAGE_KEY = 'win_sim_eventlog_v1';
const MAX_ENTRIES = 80;

function makeSeedEvents(): OsEventEntry[] {
  const now = Date.now();
  return [
    {
      id: 'seed-1',
      timestamp: now - 1000 * 60 * 8,
      log: 'System',
      level: 'Information',
      eventId: 6009,
      source: 'EventLog',
      message: 'Windows Museum kernel initialized (Windows Museum · Collector\'s Edition).',
      details: 'Virtual hardware abstraction layer loaded successfully.',
      era: 'system',
    },
    {
      id: 'seed-2',
      timestamp: now - 1000 * 60 * 7,
      log: 'System',
      level: 'Information',
      eventId: 6005,
      source: 'EventLog',
      message: 'The Event Log service was started.',
      details: 'Persistent ring buffer enabled (max 80 entries).',
      era: 'system',
    },
    {
      id: 'seed-3',
      timestamp: now - 1000 * 60 * 6,
      log: 'System',
      level: 'Information',
      eventId: 7036,
      source: 'Service Control Manager',
      message: 'The Themes / Desktop Window Manager service entered the running state.',
      details: 'Aero glass compositor ready.',
      era: 'vista',
    },
    {
      id: 'seed-4',
      timestamp: now - 1000 * 60 * 5,
      log: 'Security',
      level: 'AuditSuccess',
      eventId: 4624,
      source: 'Microsoft-Windows-Security-Auditing',
      message: 'An account was successfully logged on (Interactive Logon Type 2).',
      details: 'Token elevation policy: UAC Secure Desktop active.',
      era: '7',
    },
    {
      id: 'seed-5',
      timestamp: now - 1000 * 60 * 4,
      log: 'Application',
      level: 'Information',
      eventId: 1001,
      source: 'Windows Shell',
      message: 'Desktop Shell initialized and Shared Time-Travel VFS mounted.',
      details: 'Drives C:\\, D:\\, and A:\\ verified.',
      era: 'xp',
    },
    {
      id: 'seed-6',
      timestamp: now - 1000 * 60 * 3,
      log: 'Application',
      level: 'Information',
      eventId: 1116,
      source: 'Windows Defender',
      message: 'Real-time protection signature engine initialized.',
      details: 'No active threats detected at startup.',
      era: '7',
    },
  ];
}

let cachedLog: OsEventEntry[] | null = null;
const listeners = new Set<() => void>();

function loadInitial(): OsEventEntry[] {
  if (typeof window === 'undefined') return makeSeedEvents();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.slice(0, MAX_ENTRIES) as OsEventEntry[];
      }
    }
  } catch {
    /* ignore storage errors */
  }
  return makeSeedEvents();
}

export function getOsEventLog(): OsEventEntry[] {
  if (!cachedLog) cachedLog = loadInitial();
  return cachedLog;
}

function saveAndNotify(next: OsEventEntry[]): void {
  cachedLog = next;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore quota errors */
    }
  }
  listeners.forEach((fn) => fn());
}

export function logOsEvent(
  input: Omit<OsEventEntry, 'id' | 'timestamp'>,
): OsEventEntry {
  const entry: OsEventEntry = {
    ...input,
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };
  const current = getOsEventLog();
  const next = [entry, ...current].slice(0, MAX_ENTRIES);
  saveAndNotify(next);
  return entry;
}

export function clearOsEventLog(): void {
  const clearedMarker: OsEventEntry = {
    id: `ev-clr-${Date.now()}`,
    timestamp: Date.now(),
    log: 'System',
    level: 'AuditSuccess',
    eventId: 1102,
    source: 'EventLog',
    message: 'The audit/event log was cleared by the user.',
    details: 'Previous records removed from ring buffer.',
  };
  saveAndNotify([clearedMarker]);
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useOsEventLog(): OsEventEntry[] {
  return useSyncExternalStore(subscribe, getOsEventLog, getOsEventLog);
}
