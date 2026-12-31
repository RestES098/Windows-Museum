/**
 * Phase 5F-2A: Authentic 1995/1998 `Dial-Up Networking` (`Connect To — Museum ISP 56K`)
 * - Real 4-stage Web Audio 56K V.90 Handshake (`playDialup56kHandshake` via `retroBootAudio.ts`)
 * - Live modem LEDs (`TR`, `MR`, `SD`, `RD`, `CD`), animated throughput sparkline,
 *   session timer & packet counters syncing the Blinking Dual-Monitor Tray Icon!
 * - Reusable `DialUpMiniSurface` for MobileMuseumCompanion's `Early Era Classics` sheet.
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  playDialup56kHandshake,
  type DialupHandshakeStage,
} from '../audio/retroBootAudio';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { claimTopZIndex } from '../system/windowStackStore';

export const DIALUP_OPEN_EVENT = 'wes:open-dialup-networking';

export function openDialUpNetworking(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DIALUP_OPEN_EVENT));
}

export interface DialUpSessionState {
  connected: boolean;
  dialing: boolean;
  stage: DialupHandshakeStage | 'idle' | 'verifying';
  statusText: string;
  baudRate: number;
  ispName: string;
  phoneNumber: string;
  username: string;
  connectedAt: number | null;
  bytesSent: number;
  bytesRecv: number;
  txBlink: boolean;
  rxBlink: boolean;
  history: number[];
}

let session: DialUpSessionState = {
  connected: false,
  dialing: false,
  stage: 'idle',
  statusText: 'Ready to dial.',
  baudRate: 56000,
  ispName: 'Museum ISP 56K',
  phoneNumber: '555-0198',
  username: 'museum_guest',
  connectedAt: null,
  bytesSent: 0,
  bytesRecv: 0,
  txBlink: false,
  rxBlink: false,
  history: Array(20).fill(0),
};

const listeners = new Set<() => void>();
let abortRef: AbortController | null = null;
let packetTimer: number | null = null;

function emit(patch: Partial<DialUpSessionState>): void {
  session = { ...session, ...patch };
  listeners.forEach((fn) => fn());
}

function stopPacketLoop(): void {
  if (packetTimer !== null) {
    window.clearInterval(packetTimer);
    packetTimer = null;
  }
}

function startPacketLoop(): void {
  stopPacketLoop();
  packetTimer = window.setInterval(() => {
    const tx = Math.random() > 0.35;
    const rx = Math.random() > 0.25;
    const sentInc = tx ? Math.floor(80 + Math.random() * 420) : 0;
    const recvInc = rx ? Math.floor(240 + Math.random() * 1950) : 0;
    const kbps = Number(((sentInc + recvInc) / 1024 * 1.4).toFixed(1));
    emit({
      bytesSent: session.bytesSent + sentInc,
      bytesRecv: session.bytesRecv + recvInc,
      txBlink: tx,
      rxBlink: rx,
      history: [...session.history.slice(1), Math.min(56, kbps)],
    });
  }, 650);
}

export function disconnectDialUp(): void {
  if (abortRef) {
    abortRef.abort();
    abortRef = null;
  }
  stopPacketLoop();
  emit({
    connected: false,
    dialing: false,
    stage: 'idle',
    statusText: 'Disconnected.',
    connectedAt: null,
    txBlink: false,
    rxBlink: false,
    history: Array(20).fill(0),
  });
}

export async function startDialUpConnection(
  phoneNumber: string,
  username: string,
): Promise<void> {
  if (session.dialing || session.connected) return;
  if (abortRef) abortRef.abort();
  const ac = new AbortController();
  abortRef = ac;
  const cleanPhone = phoneNumber.trim() || '555-0198';
  const cleanUser = username.trim() || 'museum_guest';

  emit({
    dialing: true,
    connected: false,
    stage: 'dialtone',
    phoneNumber: cleanPhone,
    username: cleanUser,
    statusText: 'Opening modem port COM3...',
    bytesSent: 0,
    bytesRecv: 0,
    history: Array(20).fill(0),
  });

  const ok = await playDialup56kHandshake(
    (stage) => {
      if (ac.signal.aborted) return;
      const msg =
        stage === 'dialtone'
          ? 'Checking dial tone...'
          : stage === 'dtmf'
            ? `Dialing ${cleanPhone}...`
            : stage === 'answer'
              ? 'Waiting for answer from remote modem...'
              : stage === 'carrier'
                ? 'Negotiating V.90 56K carrier...'
                : 'Verifying username and password...';
      emit({
        stage,
        statusText: msg,
        txBlink: stage === 'dtmf' || stage === 'carrier',
        rxBlink: stage === 'answer' || stage === 'carrier',
      });
    },
    ac.signal,
    cleanPhone,
  );

  if (!ok || ac.signal.aborted) {
    return;
  }

  emit({ stage: 'verifying', statusText: 'Verifying username and password...' });
  await new Promise((r) => window.setTimeout(r, 380));
  if (ac.signal.aborted) return;

  abortRef = null;
  emit({
    dialing: false,
    connected: true,
    stage: 'connected',
    statusText: 'Connected at 56,000 bps!',
    connectedAt: Date.now(),
    bytesSent: 1024,
    bytesRecv: 3584,
    txBlink: true,
    rxBlink: true,
  });
  startPacketLoop();
}

export function useDialUpSession(): DialUpSessionState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => session,
    () => session,
  );
}

function fmtDuration(startMs: number | null, nowMs: number): string {
  if (!startMs) return '00:00:00';
  const totalSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

const ModemIllustrationSVG: React.FC<{ tx: boolean; rx: boolean; connected: boolean }> = ({
  tx,
  rx,
  connected,
}) => (
  <svg width="56" height="44" viewBox="0 0 56 44" aria-hidden="true" className="shrink-0">
    {/* Classic 1998 phone handset + external 56K modem box */}
    <rect x="4" y="22" width="48" height="16" rx="2" fill="#D4D0C8" stroke="#404040" strokeWidth="1.5" />
    <rect x="6" y="24" width="44" height="5" fill="#1E293B" />
    {/* LEDs */}
    <circle cx="12" cy="26.5" r="1.7" fill={connected || tx || rx ? '#22C55E' : '#475569'} />
    <circle cx="19" cy="26.5" r="1.7" fill={tx ? '#EF4444' : '#475569'} />
    <circle cx="26" cy="26.5" r="1.7" fill={rx ? '#38BDF8' : '#475569'} />
    <circle cx="33" cy="26.5" r="1.7" fill={connected ? '#FACC15' : '#475569'} />
    {/* Telephone handset */}
    <path d="M12 16 Q28 4 44 16 L40 20 Q28 12 16 20 Z" fill="#334155" stroke="#0F172A" strokeWidth="1.4" />
    <rect x="9" y="14" width="8" height="6" rx="2" fill="#1E293B" />
    <rect x="39" y="14" width="8" height="6" rx="2" fill="#1E293B" />
    <text x="10" y="36" fill="#0F172A" fontSize="6" fontWeight="bold" fontFamily="monospace">56K V.90</text>
  </svg>
);

export const DialUpMiniSurface: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const s = useDialUpSession();
  const lang = useRealismStore((st) => st.lang);
  const isFa = lang === 'fa';
  const [phone, setPhone] = useState(s.phoneNumber);
  const [user, setUser] = useState(s.username);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!s.connected) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [s.connected]);

  return (
    <div
      data-testid="dialup-mini-surface"
      className={`rounded-xl border border-white/15 bg-slate-900/90 text-white p-3 space-y-2.5 text-xs ${
        compact ? '' : 'shadow-lg'
      }`}
    >
      <div className="flex items-center gap-3">
        <ModemIllustrationSVG tx={s.txBlink} rx={s.rxBlink} connected={s.connected} />
        <div className="min-w-0 flex-1">
          <div className="font-bold text-cyan-300 truncate">
            {isFa ? 'مودم دایال‌آپ 56K V.90' : 'Museum ISP 56K V.90'}
          </div>
          <div className="text-[11px] text-slate-300 truncate">{s.statusText}</div>
          {s.connected && (
            <div className="text-[10.5px] font-mono text-emerald-300 mt-0.5 tabular-nums">
              {fmtDuration(s.connectedAt, nowMs)} | RX {(s.bytesRecv / 1024).toFixed(1)} KB | TX {(s.bytesSent / 1024).toFixed(1)} KB
            </div>
          )}
        </div>
      </div>

      {/* Live Modem LEDs */}
      <div className="grid grid-cols-5 gap-1 text-center font-mono text-[9.5px]">
        {[
          { k: 'TR', on: s.dialing || s.connected },
          { k: 'MR', on: true },
          { k: 'SD', on: s.txBlink },
          { k: 'RD', on: s.rxBlink },
          { k: 'CD', on: s.connected },
        ].map((led) => (
          <div
            key={led.k}
            className="py-1 rounded bg-black/50 border border-white/10 flex items-center justify-center gap-1"
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ background: led.on ? (led.k === 'SD' ? '#EF4444' : led.k === 'RD' ? '#38BDF8' : '#22C55E') : '#334155' }}
            />
            <span>{led.k}</span>
          </div>
        ))}
      </div>

      {!s.connected && !s.dialing && (
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <input
            type="text"
            value={user}
            onChange={(e) => setUser(e.target.value)}
            placeholder="Username"
            className="px-2 py-1.5 rounded bg-slate-950 border border-white/20 text-white outline-none select-text"
          />
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="555-0198"
            className="px-2 py-1.5 rounded bg-slate-950 border border-white/20 text-white font-mono outline-none select-text"
          />
        </div>
      )}

      <div className="flex items-center gap-2">
        {!s.connected ? (
          <button
            type="button"
            disabled={s.dialing}
            onClick={() => void startDialUpConnection(phone, user)}
            className="flex-1 min-h-[38px] rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold disabled:opacity-50 cursor-pointer"
          >
            {s.dialing
              ? isFa ? 'در حال شماره‌گیری...' : 'Connecting...'
              : isFa ? 'اتصال با صدای 56K' : 'Dial 56K ISP'}
          </button>
        ) : (
          <button
            type="button"
            onClick={disconnectDialUp}
            className="flex-1 min-h-[38px] rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
          >
            {isFa ? 'قطع اتصال' : 'Disconnect'}
          </button>
        )}
        {s.dialing && (
          <button
            type="button"
            onClick={disconnectDialUp}
            className="min-h-[38px] px-3 rounded-lg bg-white/15 hover:bg-white/25 font-semibold cursor-pointer"
          >
            {isFa ? 'لغو' : 'Cancel'}
          </button>
        )}
      </div>
    </div>
  );
};

export const DialUpNetworkingApp: React.FC = () => {
  const s = useDialUpSession();
  const era = useSystem((st) => st.era);
  const [open, setOpen] = useState(false);
  const [zIndex, setZIndex] = useState<number>(() => claimTopZIndex());
  const [phone, setPhone] = useState(s.phoneNumber);
  const [username, setUsername] = useState(s.username);
  const [password, setPassword] = useState('********');
  const [savePwd, setSavePwd] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pos, setPos] = useState({ x: 180, y: 120 });
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const onOpen = () => {
      setZIndex(claimTopZIndex());
      setOpen(true);
    };
    window.addEventListener(DIALUP_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(DIALUP_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open || !s.connected) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, s.connected]);

  if (!open) return null;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y };
    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - 280, dragRef.current.ox + (ev.clientX - dragRef.current.sx))),
        y: Math.max(40, Math.min(window.innerHeight - 160, dragRef.current.oy + (ev.clientY - dragRef.current.sy))),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const title = s.connected
    ? `Connected to ${s.ispName}`
    : s.dialing
      ? `Connecting to ${s.ispName}`
      : 'Connect To';

  return (
    <div
      data-testid="dialup-networking-window"
      className="fixed w-[390px] max-w-[95vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] text-[11px] select-none"
      onPointerDown={() => setZIndex(claimTopZIndex())}
      style={{
        left: typeof window !== 'undefined' ? Math.max(8, Math.min(pos.x, window.innerWidth - 398)) : pos.x,
        top: typeof window !== 'undefined' ? Math.max(56, Math.min(pos.y, window.innerHeight - 300)) : pos.y,
        zIndex,
        fontFamily: '"MS Sans Serif", Tahoma, sans-serif',
      }}
    >
      {/* Classic 1998 Titlebar */}
      <div
        onPointerDown={startDrag}
        className="h-6 px-2 flex items-center justify-between text-white font-bold cursor-grab active:cursor-grabbing"
        style={{
          background:
            era === '95'
              ? 'linear-gradient(90deg, #000080 0%, #1084D0 100%)'
              : 'linear-gradient(90deg, #0054E3 0%, #3593FF 100%)',
        }}
      >
        <span className="truncate">{title}</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[10px] leading-none flex items-center justify-center cursor-pointer"
          aria-label="Close"
        >
          x
        </button>
      </div>

      <div className="p-3.5 space-y-3">
        <div className="flex items-start gap-3">
          <ModemIllustrationSVG tx={s.txBlink} rx={s.rxBlink} connected={s.connected} />
          <div className="flex-1 space-y-1">
            <div className="font-bold">{s.ispName}</div>
            <div className="text-neutral-700 leading-snug">{s.statusText}</div>
            <div className="flex items-center gap-2 pt-1 font-mono text-[9.5px]">
              {[
                { k: 'TR', on: s.dialing || s.connected },
                { k: 'MR', on: true },
                { k: 'SD', on: s.txBlink },
                { k: 'RD', on: s.rxBlink },
                { k: 'CD', on: s.connected },
              ].map((led) => (
                <span key={led.k} className="inline-flex items-center gap-0.5">
                  <span
                    className="w-2 h-2 rounded-full border border-black/40"
                    style={{
                      background: led.on
                        ? led.k === 'SD'
                          ? '#EF4444'
                          : led.k === 'RD'
                            ? '#0284C7'
                            : '#16A34A'
                        : '#808080',
                    }}
                  />
                  {led.k}
                </span>
              ))}
            </div>
          </div>
        </div>

        {!s.connected ? (
          <div className="space-y-2 border-t border-white pt-2.5">
            <label className="grid grid-cols-[92px_1fr] items-center gap-2">
              <span>User name:</span>
              <input
                type="text"
                value={username}
                disabled={s.dialing}
                onChange={(e) => setUsername(e.target.value)}
                className="px-1.5 py-0.5 bg-white border-2 border-inset border-[#808080] outline-none select-text"
              />
            </label>
            <label className="grid grid-cols-[92px_1fr] items-center gap-2">
              <span>Password:</span>
              <input
                type="password"
                value={password}
                disabled={s.dialing}
                onChange={(e) => setPassword(e.target.value)}
                className="px-1.5 py-0.5 bg-white border-2 border-inset border-[#808080] outline-none select-text"
              />
            </label>
            <label className="grid grid-cols-[92px_1fr] items-center gap-2">
              <span>Phone number:</span>
              <input
                type="text"
                value={phone}
                disabled={s.dialing}
                onChange={(e) => setPhone(e.target.value)}
                className="px-1.5 py-0.5 bg-white border-2 border-inset border-[#808080] font-mono outline-none select-text"
              />
            </label>
            <label className="flex items-center gap-1.5 pl-[100px] cursor-pointer">
              <input
                type="checkbox"
                checked={savePwd}
                disabled={s.dialing}
                onChange={(e) => setSavePwd(e.target.checked)}
              />
              <span>Save password</span>
            </label>
          </div>
        ) : (
          <div className="space-y-2 bg-white border-2 border-inset border-[#808080] p-2.5 font-mono text-[10.5px]">
            <div className="flex justify-between">
              <span className="text-neutral-600">Speed:</span>
              <span className="font-bold text-emerald-800">56,000 bps (V.90)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-600">Duration:</span>
              <span className="tabular-nums font-bold">{fmtDuration(s.connectedAt, nowMs)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-600">Bytes received:</span>
              <span className="tabular-nums">{s.bytesRecv.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-600">Bytes sent:</span>
              <span className="tabular-nums">{s.bytesSent.toLocaleString()}</span>
            </div>
            {/* Live 56K Throughput Sparkline */}
            <svg viewBox="0 0 200 32" className="w-full h-8 bg-black border border-neutral-600" aria-hidden="true">
              <polyline
                fill="none"
                stroke="#22D3EE"
                strokeWidth="1.8"
                points={s.history
                  .map((v, i) => `${(i / Math.max(1, s.history.length - 1)) * 200},${30 - Math.min(28, v * 2.5)}`)
                  .join(' ')}
              />
            </svg>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          {!s.connected ? (
            <>
              <button
                type="button"
                data-testid="dialup-dial-btn"
                disabled={s.dialing}
                onClick={() => void startDialUpConnection(phone, username)}
                className="min-w-[82px] py-1 px-3 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-bold cursor-pointer disabled:opacity-50"
              >
                {s.dialing ? 'Dialing...' : 'Dial'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (s.dialing) disconnectDialUp();
                  else setOpen(false);
                }}
                className="min-w-[74px] py-1 px-3 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                data-testid="dialup-disconnect-btn"
                onClick={disconnectDialUp}
                className="min-w-[92px] py-1 px-3 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
              >
                Disconnect
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-w-[74px] py-1 px-3 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
              >
                Hide
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
