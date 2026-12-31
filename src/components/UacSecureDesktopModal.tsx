/**
 * Phase 5F-2B-Ultra: Bulletproof Unified UAC Secure Desktop Modal
 * - Portaled strictly into document.body at explicit zIndex: 15000 so NO CSS
 *   filter/transform/backdrop-filter stacking context can ever hide or clip it.
 * - Subscribes to canonical uacStore.ts (useUacRequest) AND bridges legacy
 *   useSystem.uacRequest triggers cleanly (including read-only Start Menu/Explorer).
 * - Renders BOTH Verified Microsoft Publisher (Blue/Teal) AND Unknown Publisher (Amber) shields.
 * - Honors Win 7 4-level UAC slider: Level 2/3 dim desktop; Level 1 notifies WITHOUT dimming.
 * - Zero Unicode emojis or dingbats — crisp inline SVGs only.
 */
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { emitOsNotification } from '../system/EraNotificationToast';
import { getLiveAudioMix, useSystemSettings } from '../system/systemSettingsStore';
import { requestUacElevation, resolveUac, useUacRequest } from '../system/uacStore';
import { useRealismStore } from './realismStore';

let sharedAudioCtx: AudioContext | null = null;

function playUacGlassChime(muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const mix = getLiveAudioMix();
    if (!mix.systemSoundsEnabled || mix.master <= 0 || mix.system <= 0) return;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtor();
    const ctx = sharedAudioCtx;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const volScale = Math.max(0.05, Math.min(1, mix.master * mix.system));
    const tones = [
      { freq: 880, start: 0, dur: 0.24, gain: 0.09 * volScale },
      { freq: 1174.66, start: 0.085, dur: 0.36, gain: 0.085 * volScale },
    ];
    for (const t of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(t.freq, now + t.start);
      gain.gain.setValueAtTime(0.0001, now + t.start);
      gain.gain.linearRampToValueAtTime(t.gain, now + t.start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t.start + t.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t.start);
      osc.stop(now + t.start + t.dur + 0.04);
    }
  } catch {
    /* audio unavailable */
  }
}

export const UacShieldSvg: React.FC<{ size?: number; verified?: boolean }> = ({
  size = 36,
  verified = true,
}) => {
  if (!verified) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" className="shrink-0">
        <path
          d="M18 2.5 L31 7.2 V17.2 C31 25.8 25.4 31.2 18 33.8 C10.6 31.2 5 25.8 5 17.2 V7.2 Z"
          fill="#B45309"
          stroke="#FEF3C7"
          strokeWidth="1.5"
        />
        <path
          d="M18 4.4 L29 8.4 V17.2 C29 24.4 24.3 29.2 18 31.6 C11.7 29.2 7 24.4 7 17.2 V8.4 Z"
          fill="#F59E0B"
        />
        <path d="M18 4.4 L29 8.4 V16 H18 Z" fill="#FDE68A" fillOpacity="0.45" />
        <rect x="16.2" y="10.2" width="3.6" height="11.2" rx="1.4" fill="#FFFFFF" />
        <circle cx="18" cy="25.2" r="2.1" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="uac-gloss-verified" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M18 2.5 L31 7.2 V17.2 C31 25.8 25.4 31.2 18 33.8 C10.6 31.2 5 25.8 5 17.2 V7.2 Z"
        fill="#1E3A8A"
        stroke="#E2E8F0"
        strokeWidth="1.5"
      />
      <path d="M18 4.2 V17.8 H6.8 V8.4 Z" fill="#2563EB" />
      <path d="M18 4.2 H29.2 V17.8 H18 Z" fill="#FACC15" />
      <path d="M6.8 17.8 H18 V31.8 C11.8 29.4 7.2 24.4 6.8 17.8 Z" fill="#EAB308" />
      <path d="M18 17.8 H29.2 C28.8 24.4 24.2 29.4 18 31.8 Z" fill="#1D4ED8" />
      <path d="M18 4.2 L29.2 8.4 V17.8 H18 Z" fill="url(#uac-gloss-verified)" />
      <path
        d="M18 4.2 L29.2 8.4 V17.2 C29.2 24.6 24.4 29.4 18 31.8 C11.6 29.4 6.8 24.6 6.8 17.2 V8.4 Z"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1"
      />
    </svg>
  );
};

export const UacSecureDesktopModal: React.FC = () => {
  const era = useSystem((s) => s.era);
  const legacyReq = useSystem((s) => s.uacRequest);
  const setLegacyReq = useSystem((s) => s.setUACRequest);
  const req = useUacRequest();
  const { settings } = useSystemSettings();
  const lang = useRealismStore((s) => s.lang);
  const [muted] = useSimSetting<number>('Muted', 0);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isSupportedEra = era === 'vista' || era === '7';
  const isFa = lang === 'fa';

  // Legacy bridge: forward any read-only caller setting useSystem.uacRequest into canonical uacStore
  useEffect(() => {
    if (!isSupportedEra || !legacyReq) return;
    const forwarded = legacyReq;
    setLegacyReq(null);
    const meta = forwarded.appId ? APP_META[forwarded.appId] : undefined;
    const safeTitle = meta ? meta.title(era) : String(forwarded.appId || 'Windows Application');
    const scriptPath =
      typeof forwarded.props?.initialScriptPath === 'string'
        ? forwarded.props.initialScriptPath
        : '';
    const isUnknownScript = /\.(bat|cmd|vbs)$/i.test(scriptPath);
    requestUacElevation({
      appName: isUnknownScript ? scriptPath.split('\\').pop() || safeTitle : safeTitle,
      appId: meta ? forwarded.appId : undefined,
      publisher: isUnknownScript ? 'Unknown' : 'Microsoft Windows',
      verified: !isUnknownScript,
      commandLine: isUnknownScript
        ? scriptPath
        : `C:\\Windows\\System32\\${forwarded.appId || 'svchost'}.exe`,
      isAppChange: true,
      onAllow: () => {
        if (meta) {
          useWindowManager.getState().open(forwarded.appId, {
            ...forwarded.props,
            uacApproved: true,
          });
        } else {
          emitOsNotification({
            title: isFa ? 'دسترسی مدیر تأیید شد' : 'Administrator Access Approved',
            body: isFa
              ? `مجوز اجرای ${safeTitle} صادر شد.`
              : `Elevated permission was granted for ${safeTitle}.`,
            appName: 'User Account Control',
            iconKind: 'system',
          });
        }
      },
      onDeny: () => {
        emitOsNotification({
          title: isFa ? 'درخواست دسترسی مدیر لغو شد' : 'Elevation Canceled',
          body: isFa
            ? 'اجرای برنامه با دسترسی مدیر متوقف شد.'
            : 'Administrator permission request was declined.',
          appName: 'User Account Control',
          iconKind: 'system',
        });
      },
    });
  }, [isSupportedEra, legacyReq, era, isFa, setLegacyReq]);

  // Chime & reset details whenever a new request opens
  useEffect(() => {
    if (!req) return;
    setDetailsOpen(false);
    playUacGlassChime(muted === 1);
  }, [req, muted]);

  // Keyboard Enter (Allow) & Escape (Cancel)
  useEffect(() => {
    if (!req) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        resolveUac(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        resolveUac(true);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [req]);

  if (!req || typeof document === 'undefined' || !document.body) return null;

  const isVista = era === 'vista';
  const verified = Boolean(req.verified);
  const dimDesktop = Boolean(req.dimDesktop);
  const iconMeta = req.appId ? APP_META[req.appId] : undefined;
  const iconKind = iconMeta?.icon ?? 'settings';
  const safeUacLevel =
    settings?.uacLevel === 0 ||
    settings?.uacLevel === 1 ||
    settings?.uacLevel === 2 ||
    settings?.uacLevel === 3
      ? settings.uacLevel
      : 2;
  const safeAppName = req.appName || 'Windows Application';
  const safePublisher = req.publisher || (verified ? 'Microsoft Windows' : 'Unknown');
  const safeCommandLine = req.commandLine || 'C:\\Windows\\System32\\svchost.exe';

  const headerGradient = verified
    ? isVista
      ? 'linear-gradient(90deg, #0D5E63 0%, #1D8F94 55%, #0F3E4E 100%)'
      : 'linear-gradient(90deg, #1E63B5 0%, #3B82F6 62%, #1D4ED8 100%)'
    : 'linear-gradient(90deg, #92400E 0%, #D97706 55%, #B45309 100%)';

  const frameBg = verified
    ? isVista
      ? 'linear-gradient(180deg, rgba(16, 36, 44, 0.94) 0%, rgba(8, 18, 24, 0.97) 100%)'
      : 'linear-gradient(180deg, rgba(96, 165, 250, 0.78) 0%, rgba(30, 64, 175, 0.82) 100%)'
    : 'linear-gradient(180deg, rgba(180, 83, 9, 0.88) 0%, rgba(120, 53, 15, 0.94) 100%)';

  const modal = (
    <div
      data-testid="uac-secure-desktop-modal"
      data-uac-verified={verified ? 'true' : 'false'}
      data-uac-dim={dimDesktop ? 'true' : 'false'}
      className="fixed inset-0 flex items-center justify-center p-4 select-none"
      style={{
        zIndex: 15000,
        background: dimDesktop
          ? isVista
            ? 'radial-gradient(circle at 50% 42%, rgba(8, 36, 42, 0.74) 0%, rgba(0, 0, 0, 0.86) 100%)'
            : 'radial-gradient(circle at 50% 42%, rgba(12, 46, 88, 0.70) 0%, rgba(0, 0, 0, 0.82) 100%)'
          : 'rgba(0, 0, 0, 0)',
        backdropFilter: dimDesktop ? 'blur(3px) brightness(0.75)' : 'none',
        fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : '"Segoe UI", Tahoma, sans-serif',
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="User Account Control"
        dir={isFa ? 'rtl' : 'ltr'}
        onPointerDown={(e) => e.stopPropagation()}
        className="w-[468px] max-w-[94vw] rounded-lg overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.82)] border border-white/70 p-1.5"
        style={{ background: frameBg, backdropFilter: 'blur(16px)' }}
      >
        {/* Outer Aero Title Bar */}
        <div className="px-2.5 py-1 flex items-center justify-between text-white text-[11px] font-semibold">
          <div className="flex items-center gap-1.5">
            <UacShieldSvg size={15} verified={verified} />
            <span>{isFa ? 'کنترل حساب کاربری (UAC)' : 'User Account Control'}</span>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => resolveUac(false)}
            className="w-6 h-4 rounded-sm bg-rose-600/85 hover:bg-rose-500 text-white text-[10px] leading-none flex items-center justify-center cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="rounded overflow-hidden bg-white text-slate-900 border border-slate-500/50">
          {/* Trust Banner */}
          <div
            className="px-4 py-3 flex items-start justify-between gap-3 border-b"
            style={{
              background: headerGradient,
              color: '#FFFFFF',
              borderColor: verified ? (isVista ? '#0A3B42' : '#1E40AF') : '#78350F',
            }}
          >
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold leading-snug drop-shadow-sm">
                {verified
                  ? isVista
                    ? isFa
                      ? 'یک برنامه برای ادامه نیاز به اجازه شما دارد'
                      : 'A program needs your permission to continue'
                    : isFa
                      ? 'آیا اجازه می‌دهید این برنامه تغییراتی در رایانه اعمال کند؟'
                      : 'Do you want to allow the following program to make changes to this computer?'
                  : isVista
                    ? isFa
                      ? 'یک برنامه ناشناس درخواست دسترسی به رایانه شما را دارد'
                      : 'An unidentified program wants access to your computer'
                    : isFa
                      ? 'آیا اجازه می‌دهید این برنامه با ناشر ناشناس تغییراتی اعمال کند؟'
                      : 'Do you want to allow the following program from an unknown publisher to make changes to this computer?'}
              </div>
              <div className="text-[10.5px] text-white/95 mt-1 font-medium">
                {dimDesktop
                  ? isFa
                    ? 'دسکتاپ امن (Secure Desktop) فعال و تاریک شده است'
                    : 'Secure Desktop dimmed for protection'
                  : isFa
                    ? 'سطح ۱ ویندوز ۷ — بدون تاریک کردن دسکتاپ'
                    : `Level ${safeUacLevel} — Secure Desktop dimming disabled`}
              </div>
            </div>
            <UacShieldSvg size={40} verified={verified} />
          </div>

          {/* Program Details */}
          <div className="p-4 space-y-3 bg-[#F8FAFC] text-xs">
            <div
              className={`flex items-center gap-3 p-3 rounded border bg-white ${
                verified ? 'border-slate-300' : 'border-amber-400 bg-amber-50/40'
              }`}
            >
              <EraIcon kind={iconKind} size={34} />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[13px] truncate">
                  {isFa && req.appNameFa ? req.appNameFa : safeAppName}
                </div>
                <div className="text-[11px] text-slate-700 mt-0.5">
                  {verified ? (isFa ? 'ناشر تأییدشده:' : 'Verified publisher:') : isFa ? 'ناشر:' : 'Publisher:'}{' '}
                  <span className={`font-semibold ${verified ? 'text-slate-900' : 'text-amber-800'}`}>
                    {safePublisher}
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-500">
                  {req.reason ??
                    (isFa ? 'منشأ فایل: دیسک سخت این رایانه' : 'File origin: Hard drive on this computer')}
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="uac-show-details-btn"
              onClick={() => setDetailsOpen((v) => !v)}
              className="text-[11px] font-semibold text-[#0066CC] hover:underline cursor-pointer"
            >
              {detailsOpen
                ? isFa
                  ? 'مخفی کردن جزئیات'
                  : 'Hide details'
                : isFa
                  ? 'نمایش جزئیات'
                  : 'Show details'}
            </button>

            {detailsOpen && (
              <div className="p-2.5 rounded border border-slate-300 bg-slate-100 font-mono text-[10.5px] text-slate-700 space-y-1 break-all">
                <div>
                  <span className="font-bold">Program location:</span> {safeCommandLine}
                </div>
                <div>
                  <span className="font-bold">Publisher status:</span>{' '}
                  {verified ? 'Signed & Verified (Microsoft)' : 'Unsigned / Unknown Publisher'}
                </div>
                <div>
                  <span className="font-bold">Integrity level:</span> High Mandatory Level (Admin)
                </div>
                <div>
                  <span className="font-bold">Audit log:</span> Event ID 4688 (Approve) / 4689 (Deny)
                </div>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="px-4 py-2.5 bg-[#EAEFF5] border-t border-slate-300 flex items-center justify-end gap-2 text-xs">
            <button
              type="button"
              data-testid="uac-allow-btn"
              autoFocus
              onClick={() => resolveUac(true)}
              className="min-w-[92px] px-4 py-1.5 rounded-[3px] border border-[#0B5A9D] font-bold text-slate-950 cursor-pointer hover:brightness-95"
              style={{
                background: verified
                  ? 'linear-gradient(180deg, #F0F9FF 0%, #BAE6FD 55%, #7DD3FC 100%)'
                  : 'linear-gradient(180deg, #FFFBEB 0%, #FDE68A 55%, #F59E0B 100%)',
                borderColor: verified ? '#0B5A9D' : '#B45309',
              }}
            >
              {isVista ? (isFa ? 'ادامه' : 'Continue') : isFa ? 'بله' : 'Yes'}
            </button>
            <button
              type="button"
              data-testid="uac-cancel-btn"
              onClick={() => resolveUac(false)}
              className="min-w-[92px] px-4 py-1.5 rounded-[3px] border border-slate-400 bg-gradient-to-b from-white to-slate-200 hover:brightness-95 font-medium cursor-pointer"
            >
              {isVista ? (isFa ? 'انصراف' : 'Cancel') : isFa ? 'خیر' : 'No'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
};
