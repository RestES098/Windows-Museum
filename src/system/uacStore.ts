/**
 * Phase 5F-2B-Ultra: Single Canonical Reactive UAC Elevation Store
 * - Powers ALL Vista & Win 7 User Account Control prompts from one place.
 * - Strictly respects uacEnabled !== false AND Win 7 4-level uacLevel (0..3).
 * - Returns cached immutable snapshot for useSyncExternalStore stability.
 * - Writes real audit entries (Event ID 4688 Approved / 4689 Denied / 4672 Bypass)
 *   to osEventLogStore.ts automatically.
 */
import { useSyncExternalStore } from 'react';
import { useSystem } from '../kernel/system';
import type { AppId, EraId } from '../kernel/types';
import { logOsEvent } from './osEventLogStore';
import { getSystemSettings, type SystemSettingsCore } from './systemSettingsStore';

export interface UacElevationRequest {
  id: string;
  appName: string;
  appNameFa?: string;
  appId?: AppId;
  publisher: string;
  verified: boolean;
  commandLine: string;
  reason?: string;
  forcePrompt?: boolean;
  isAppChange?: boolean;
  dimDesktop: boolean;
  onAllow: () => void;
  onDeny?: () => void;
}

export interface RequestUacPayload {
  appName: string;
  appNameFa?: string;
  appId?: AppId;
  publisher?: string;
  verified?: boolean;
  commandLine: string;
  reason?: string;
  forcePrompt?: boolean;
  isAppChange?: boolean;
  onAllow: () => void;
  onDeny?: () => void;
}

let currentRequest: UacElevationRequest | null = null;
const listeners = new Set<() => void>();

function normalizeUacLevel(raw: unknown): 0 | 1 | 2 | 3 {
  if (raw === 0 || raw === 1 || raw === 2 || raw === 3) return raw;
  return 2;
}

export function shouldPromptUac(
  era: EraId,
  settings: Pick<SystemSettingsCore, 'uacEnabled' | 'uacLevel'>,
  isAppChange = true,
): { prompt: boolean; dimDesktop: boolean } {
  if (era !== 'vista' && era !== '7') {
    return { prompt: false, dimDesktop: false };
  }
  if (settings?.uacEnabled === false) {
    return { prompt: false, dimDesktop: false };
  }
  if (era === '7') {
    const level = normalizeUacLevel(settings?.uacLevel);
    if (level === 0) return { prompt: false, dimDesktop: false };
    if (level === 1) return { prompt: isAppChange, dimDesktop: false };
    if (level === 2) return { prompt: isAppChange, dimDesktop: true };
    return { prompt: true, dimDesktop: true };
  }
  return { prompt: true, dimDesktop: true };
}

function emit(): void {
  listeners.forEach((fn) => fn());
}

export function getUacRequest(): UacElevationRequest | null {
  return currentRequest;
}

export function requestUacElevation(payload: RequestUacPayload): boolean {
  const era = useSystem.getState().era;
  const settings = getSystemSettings();
  const isAppChange = payload.isAppChange ?? true;
  const safeLevel = normalizeUacLevel(settings?.uacLevel);
  const decision = shouldPromptUac(era, settings, isAppChange);

  if (!payload.forcePrompt && !decision.prompt) {
    try {
      logOsEvent({
        log: 'Security',
        level: 'AuditSuccess',
        eventId: 4672,
        source: 'Microsoft-Windows-Security-Auditing',
        message: `Elevated token granted without UAC prompt: ${payload.appName}`,
        details: `CommandLine=${payload.commandLine} | uacEnabled=${String(settings?.uacEnabled)} | uacLevel=${String(safeLevel)}`,
        era,
      });
    } catch {
      /* ignore log failure */
    }
    try {
      payload.onAllow();
    } catch (err) {
      console.error('[uacStore]', err);
    }
    return false;
  }

  const dimDesktop =
    payload.forcePrompt && era === '7'
      ? safeLevel >= 2
      : payload.forcePrompt
        ? true
        : decision.dimDesktop;

  const verified = payload.verified ?? true;
  currentRequest = {
    id: `uac-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    appName: payload.appName,
    appNameFa: payload.appNameFa,
    appId: payload.appId,
    publisher: payload.publisher ?? (verified ? 'Microsoft Windows' : 'Unknown'),
    verified,
    commandLine: payload.commandLine,
    reason: payload.reason,
    forcePrompt: payload.forcePrompt,
    isAppChange,
    dimDesktop,
    onAllow: payload.onAllow,
    onDeny: payload.onDeny,
  };
  useSystem.setState({ startOpen: false });
  emit();
  return true;
}

export function clearUacRequest(): void {
  if (!currentRequest) return;
  currentRequest = null;
  emit();
}

export function resolveUac(approved: boolean): void {
  const req = currentRequest;
  if (!req) return;
  currentRequest = null;
  emit();

  const era = useSystem.getState().era;
  if (approved) {
    try {
      logOsEvent({
        log: 'Security',
        level: 'AuditSuccess',
        eventId: 4688,
        source: 'Microsoft-Windows-Security-Auditing',
        message: `UAC elevation approved for ${req.appName} (${req.verified ? 'Verified' : 'Unknown'} publisher).`,
        details: `CommandLine=${req.commandLine} | Publisher=${req.publisher} | DimDesktop=${String(req.dimDesktop)}`,
        era,
      });
    } catch {
      /* ignore log failure */
    }
    try {
      req.onAllow();
    } catch (err) {
      console.error('[uacStore]', err);
    }
  } else {
    try {
      logOsEvent({
        log: 'Security',
        level: 'AuditFailure',
        eventId: 4689,
        source: 'Microsoft-Windows-Security-Auditing',
        message: `UAC elevation denied by user for ${req.appName}.`,
        details: `CommandLine=${req.commandLine} | Publisher=${req.publisher}`,
        era,
      });
    } catch {
      /* ignore log failure */
    }
    try {
      req.onDeny?.();
    } catch (err) {
      console.error('[uacStore]', err);
    }
  }
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useUacRequest(): UacElevationRequest | null {
  return useSyncExternalStore(subscribe, getUacRequest, getUacRequest);
}
