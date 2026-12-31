/**
 * Phase 6A-3B: `AboutModal v4.5` — Final Cinema-Grade Architecture Showcase
 * - Authentic official inline-SVG logos (`BrandEmblems.tsx`):
 *   * Google Antigravity ascending curved Arch (`A`-arch) on Hub
 *   * Anthropic Claude 12-ray Warm Terracotta (#D97757) starburst
 *   * Google Gemini 4-pointed curved spark (`neon` cyan-violet & `carbon` metallic silver-indigo)
 *   * Exact sharp 2x2 Microsoft corporate mark (#F25022/#7FBA00/#00A4EF/#FFB900)
 * - Fixed RTL bidi numeric stats (`dir="ltr"` on all values: 9, 40+, 320+, 127+, 16+ / 14, 100%).
 * - Exact RTL/LTR color-matched SVG circuit wires + animated data pulses (zero overlap).
 * - Balanced 4x2 icon-card `Tech Stack` grid with `Build 3.0 · Open Source` in section header.
 * - Elevated metallic `Collector's Edition` seal, horizon sheen & glass atmosphere.
 * - Full bilingual Industrial Engineering / Vibe Coding Creator Manifesto (AboutModal ONLY).
 * - Official Microsoft Copyright & Non-Affiliation Legal Plaque (`data-testid="about-microsoft-copyright"`).
 * - Zero Unicode emojis, zero raw dingbats, zero raw social URLs.
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import {
  BLUEPRINT_TECHNIQUES,
  CREATOR_META,
  type AiModelId,
  type BlueprintTechnique,
} from '../config/creatorMeta';
import { ERA_MUSEUM_META, LIVE_FEATURES } from '../data/featureRegistry';
import { useSystem } from '../kernel/system';
import { ERA_ORDER } from '../kernel/types';
import { useSystemSettings } from '../system/systemSettingsStore';
import {
  AntigravityOfficialLogo,
  ClaudeOfficialLogo,
  GeminiOfficialLogo,
  MicrosoftOfficialLogo,
  TechStackIcon,
} from './BrandEmblems';
import { EraWindowsLogo } from './EraWindowsLogos';
import { useRealismStore } from './realismStore';

export interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

type TelemetryTabId = 'stack' | 'inside' | 'philosophy';

const MODAL_Z = 12500;

const ABOUT_V45_CSS = `
@keyframes about4-enter {
  0% { opacity: 0; transform: scale(0.978) translateY(8px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes about4-ring-pulse {
  0%, 100% { transform: scale(1); opacity: 0.45; }
  50% { transform: scale(1.09); opacity: 0.9; }
}
@keyframes about4-dash-flow {
  0% { stroke-dashoffset: 36; }
  100% { stroke-dashoffset: 0; }
}
@keyframes about4-sheen {
  0% { transform: translateX(-140%) skewX(-20deg); }
  100% { transform: translateX(260%) skewX(-20deg); }
}
@keyframes about4-seal-sweep {
  0%, 72% { transform: translateX(-150%) skewX(-22deg); }
  100% { transform: translateX(290%) skewX(-22deg); }
}
@keyframes about4-horizon {
  0%, 100% { opacity: 0.16; transform: translateX(-50%) scaleX(1); }
  50% { opacity: 0.28; transform: translateX(-50%) scaleX(1.08); }
}
.about4-modal-in { animation: about4-enter 230ms cubic-bezier(0.22, 1, 0.36, 1) both; }
.about4-pulse-ring { animation: about4-ring-pulse 2.6s ease-in-out infinite; }
.about4-dash-flow { animation: about4-dash-flow 1.35s linear infinite; }
.about4-seal-sweep { animation: about4-seal-sweep 4.2s ease-in-out infinite; }
.about4-horizon { animation: about4-horizon 9s ease-in-out infinite; }
.group:hover .about4-sheen { animation: about4-sheen 0.95s ease-out forwards; }
@media (prefers-reduced-motion: reduce) {
  .about4-modal-in, .about4-pulse-ring, .about4-dash-flow, .about4-seal-sweep, .about4-horizon { animation: none !important; }
  .group:hover .about4-sheen { animation: none !important; }
}
`;

const ENGINE_WIRE_COLORS: Record<AiModelId, string> = {
  opus: '#D97757',
  neon: '#38BDF8',
  carbon: '#A5B4FC',
};

const TECH_COLORS: string[] = [
  '#38BDF8',
  '#60A5FA',
  '#2DD4BF',
  '#FBBF24',
  '#A78BFA',
  '#34D399',
  '#F472B6',
  '#818CF8',
];

const EngineBrandMedallion: React.FC<{
  id: AiModelId;
  active?: boolean;
  compact?: boolean;
  sharp?: boolean;
}> = ({ id, active = false, compact = false, sharp = false }) => {
  const color = ENGINE_WIRE_COLORS[id];
  const dim = compact ? 'w-8 h-8' : 'w-10 h-10';
  const logoSize = compact ? 19 : 24;
  const radius = sharp ? 'rounded-none' : compact ? 'rounded-lg' : 'rounded-xl';

  return (
    <span
      className={`${dim} ${radius} border flex items-center justify-center shrink-0 transition-all`}
      style={{
        background:
          id === 'carbon'
            ? 'linear-gradient(145deg, rgba(148,163,184,0.22), rgba(15,23,42,0.88))'
            : `linear-gradient(145deg, ${color}28, rgba(10,16,30,0.9))`,
        borderColor: active ? color : `${color}55`,
        boxShadow: active
          ? `0 0 18px ${color}45, inset 0 1px 0 rgba(255,255,255,0.28)`
          : 'inset 0 1px 0 rgba(255,255,255,0.18)',
      }}
    >
      {id === 'opus' ? (
        <ClaudeOfficialLogo size={logoSize} />
      ) : id === 'neon' ? (
        <GeminiOfficialLogo variant="neon" size={logoSize} />
      ) : (
        <GeminiOfficialLogo variant="carbon" size={logoSize} />
      )}
    </span>
  );
};

const StatMedallionIcon: React.FC<{
  kind: 'layers' | 'clock' | 'code' | 'cpu' | 'gamepad' | 'shield';
  color: string;
}> = ({ kind, color }) => {
  const base = {
    width: 14,
    height: 14,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.65,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (kind) {
    case 'layers':
      return (
        <svg {...base}>
          <path d="M8 2.2L14 5.5 8 8.8 2 5.5 8 2.2Z" />
          <path d="M2.2 8.4L8 11.6l5.8-3.2M2.2 11.2L8 14.3l5.8-3.1" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...base}>
          <circle cx="8" cy="8" r="5.8" />
          <path d="M8 4.8V8l2.4 1.6" />
        </svg>
      );
    case 'code':
      return (
        <svg {...base}>
          <path d="M5.2 4.5L1.8 8l3.4 3.5M10.8 4.5L14.2 8l-3.4 3.5M9.1 3.2L6.9 12.8" />
        </svg>
      );
    case 'cpu':
      return (
        <svg {...base}>
          <rect x="4.5" y="4.5" width="7" height="7" rx="1" />
          <path d="M6.5 2v2.5M9.5 2v2.5M6.5 11.5V14M9.5 11.5V14M2 6.5h2.5M2 9.5h2.5M11.5 6.5H14M11.5 9.5H14" />
        </svg>
      );
    case 'gamepad':
      return (
        <svg {...base}>
          <rect x="2" y="4.8" width="12" height="6.8" rx="2.6" />
          <path d="M5.2 8.2h2M6.2 7.2v2M10.6 7.5h.01M11.8 8.8h.01" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...base}>
          <path d="M8 2l5 2.1v3.7c0 3.2-2.2 5.4-5 6.2-2.8-.8-5-3-5-6.2V4.1L8 2Z" />
          <path d="M5.7 8.1L7.3 9.7l3.2-3.4" />
        </svg>
      );
  }
};

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  const uid = useId().replace(/:/g, '');
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const setLang = useRealismStore((s) => s.setLang);
  const { settings: sysSettings } = useSystemSettings();

  const [hoveredModel, setHoveredModel] = useState<AiModelId | null>(null);
  const [lockedModel, setLockedModel] = useState<AiModelId | null>(null);
  const [hoveredTechId, setHoveredTechId] = useState<BlueprintTechnique['id'] | null>(null);
  const [lockedTechId, setLockedTechId] = useState<BlueprintTechnique['id'] | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [telemetryTab, setTelemetryTab] = useState<TelemetryTabId>('stack');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const syncTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  const reducedMotion = sysSettings.reducedMotion || prefersReducedMotion;

  const handleHubSync = () => {
    setLockedModel(null);
    setHoveredModel(null);
    setLockedTechId(null);
    setSyncingAll(true);
    if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      setSyncingAll(false);
      syncTimerRef.current = null;
    }, 2600);
  };

  const handleCopySummary = async () => {
    const summaryText =
      lang === 'fa'
        ? `${CREATOR_META.editionBadgeFa} (۱۹۸۵–۲۰۲۶) — شبیه‌ساز تعاملی ۹ نسل ویندوز (۱۱ ویرایش)، ۱۶+ بازی کلاسیک، ۱۴ وب‌سایت تاریخی، موتور صوتی DSP ده نسلی و فایل‌سیستم مشترک VFS. ۱۰۰٪ کد سمت کاربر (صفر فایل خارجی). طراحی و ساخت: ${CREATOR_META.creatorNameFa} (${CREATOR_META.githubHandle}).`
        : `${CREATOR_META.editionBadgeEn} (1985–2026) — Interactive museum of 9 Windows generations (11 editions), 16+ classic games, 14 era websites, 10-era Web Audio DSP, and shared persistent VFS. 100% pure client-side code (zero external assets). Curated & engineered by ${CREATOR_META.creatorNameEn} (${CREATOR_META.githubHandle}).`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
      } else {
        throw new Error('Clipboard unavailable');
      }
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = summaryText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        /* ignore copy fallback error */
      }
    }
    setCopiedSummary(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedSummary(false), 2200);
  };

  if (!open) return null;

  const isFa = lang === 'fa';
  const isSharpMetro = era === '8';
  const isAeroEra = era === 'vista' || era === '7';
  const isMicaEra = era === '11';
  const eraMeta = ERA_MUSEUM_META[era] ?? ERA_MUSEUM_META['11'];
  const accentHex = eraMeta.accentHex;

  const rOuter = isSharpMetro ? 'rounded-none' : 'rounded-2xl';
  const rCard = isSharpMetro ? 'rounded-none' : 'rounded-xl';
  const rBtn = isSharpMetro ? 'rounded-none' : 'rounded-lg';
  const rPill = isSharpMetro ? 'rounded-none' : 'rounded-full';

  const activeTechId = hoveredTechId ?? lockedTechId;
  const activeTech = activeTechId
    ? BLUEPRINT_TECHNIQUES.find((t) => t.id === activeTechId) ?? null
    : null;
  const focusedModelId = hoveredModel ?? lockedModel;
  const focusedModel = focusedModelId
    ? CREATOR_META.aiModels.find((m) => m.id === focusedModelId) ?? null
    : null;
  const anyHighlight = syncingAll || focusedModelId !== null || activeTech !== null;

  const isModelActive = (id: AiModelId): boolean => {
    if (syncingAll) return true;
    if (focusedModelId !== null) return id === focusedModelId;
    if (activeTech !== null) return activeTech.engines.includes(id);
    return false;
  };

  const glowFilterId = `orchGlow45-${uid}`;

  // Exact RTL/LTR SVG branch landing coordinates (dead-center on each 3-column engine card!)
  const targetXMap: Record<AiModelId, number> = isFa
    ? { opus: 603, neon: 360, carbon: 117 }
    : { opus: 117, neon: 360, carbon: 603 };

  const telemetryCards: Array<{
    value: string;
    label: string;
    color: string;
    icon: 'layers' | 'clock' | 'code' | 'cpu' | 'gamepad' | 'shield';
  }> = [
    {
      value: `${ERA_ORDER.length}`,
      label: isFa ? 'نسل · ۱۱ ویرایش' : 'Generations · 11 Editions',
      color: '#38BDF8',
      icon: 'layers',
    },
    {
      value: '40+',
      label: isFa ? 'سال · ۱۹۸۵ تا ۲۰۲۶' : 'Years · 1985 → 2026',
      color: '#2DD4BF',
      icon: 'clock',
    },
    {
      value: '320+',
      label: isFa ? 'ماژول به‌هم‌پیوسته' : 'TypeScript Modules',
      color: '#A78BFA',
      icon: 'code',
    },
    {
      value: `${Math.max(127, LIVE_FEATURES.length)}+`,
      label: isFa ? 'سیستم زنده و تعاملی' : 'Live OS Systems',
      color: '#F59E0B',
      icon: 'cpu',
    },
    {
      value: '16+ / 14',
      label: isFa ? 'بازی و وب‌سایت تاریخی' : 'Games & Era Websites',
      color: '#EC4899',
      icon: 'gamepad',
    },
    {
      value: '100%',
      label: isFa ? 'کد خالص · ۰ فایل خارجی' : 'Pure Code · 0 Assets',
      color: '#34D399',
      icon: 'shield',
    },
  ];

  const insideHighlights = isFa
    ? [
        { title: '۹ کنترل‌پنل و اکسپلورر تطبیقی', desc: 'تغییر کامل ساختار و طراحی از ویندوز ۱.۰ تا ۱۱ متصل به SystemSettingsStore', color: '#38BDF8' },
        { title: 'WMP هفت‌نسلی و Winamp پنج‌نسلی', desc: 'پخش واقعی MP3/MP4 و اکولایزر ۱۰ باندی متصل به کتابخانه ماندگار IndexedDB', color: '#2DD4BF' },
        { title: 'پیام‌رسان ۵ نسلی (ICQ تا Teams)', desc: 'آی‌سی‌کیو ۹۸b، یاهو ۷.۰ با نقاشی Doodle، MSN Winks، اسکایپ و مایکروسافت Teams', color: '#A78BFA' },
        { title: '۱۶+ بازی کلاسیک و سه‌بعدی', desc: 'از Reversi 1985 و SkiFree تا Pinball، شطرنج سه‌بعدی، Purble Place و Tinker 2.5D', color: '#F59E0B' },
        { title: '۱۴ وب‌سایت ماشین زمان وب', desc: 'ترمینال BBS ۱۹۸۵، CERN 1993، یاهو ۹۸، یوتیوب ۲۰۰۹ تا استودیو AI ۲۰۲۶', color: '#EC4899' },
        { title: 'جستجوی Ctrl+K و همراه موبایل', desc: 'فرمان‌بر ۸۴+ ابزار تعاملی و تجربه تمام‌صفحه لمسی برای iOS و Android', color: '#34D399' },
      ]
    : [
        { title: '9 Morphing Control Panels & Explorers', desc: 'Era-authentic Settings and File Explorers wired live to SystemSettingsStore', color: '#38BDF8' },
        { title: '7-Gen WMP + 5-Gen Winamp', desc: 'Real MP3/MP4 playback, FFT visuals, and 10-band EQ backed by IndexedDB', color: '#2DD4BF' },
        { title: '5-Gen Messenger (ICQ → Teams)', desc: 'ICQ 98b, Yahoo! 7.0 Doodle, MSN Winks, Skype Call UI & Fluent Teams', color: '#A78BFA' },
        { title: '16+ Classic Games (Reversi → Tinker)', desc: 'Reversi 1985, SkiFree, Hover! 95, Pinball, Chess Titans 3D, Purble & Tinker 2.5D', color: '#F59E0B' },
        { title: '14 Time-Travel Websites', desc: 'From 1985 Dial-Up BBS & CERN 1993 through YouTube 2009 to AI Studio 2026', color: '#EC4899' },
        { title: 'Global Ctrl+K Spotlight & Mobile Companion', desc: '84+ instant commands paired with a touch-native mobile gallery for iOS & Android', color: '#34D399' },
      ];

  const disciplineTags = isFa
    ? [
        'مهندسی صنایع (کارشناسی ارشد)',
        'تفکر سیستمی',
        'معماری پرامپت',
        'Vibe Coding',
      ]
    : [
        'Industrial Engineering (M.Sc.)',
        'Systems Thinking',
        'Prompt Architecture',
        'Vibe Coding',
      ];

  const handlePanelMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !panelRef.current) return;
    const r = panelRef.current.getBoundingClientRect();
    panelRef.current.style.setProperty('--ab-mx', `${Math.round(e.clientX - r.left)}px`);
    panelRef.current.style.setProperty('--ab-my', `${Math.round(e.clientY - r.top)}px`);
  };

  const panelBg = isMicaEra
    ? 'rgba(9,14,26,0.92)'
    : isAeroEra
      ? 'rgba(6,18,28,0.92)'
      : 'rgba(6,10,20,0.96)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFa ? 'درباره موزه ویندوز' : 'About Windows Museum'}
      data-testid="about-modal"
      data-std-cursor="true"
      dir={isFa ? 'rtl' : 'ltr'}
      onClick={onClose}
      className="fixed inset-0 flex items-center justify-center p-2 sm:p-5 bg-black/84 backdrop-blur-xl overflow-y-auto overflow-x-hidden"
      style={{
        zIndex: MODAL_Z,
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, Segoe UI, system-ui, sans-serif'
          : 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
      }}
    >
      <style>{ABOUT_V45_CSS}</style>

      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        onMouseMove={handlePanelMouseMove}
        className={`relative w-full max-w-[980px] max-h-[92dvh] overflow-y-auto overflow-x-hidden text-slate-100 border backdrop-blur-2xl transition-colors duration-300 ${
          reducedMotion ? '' : 'about4-modal-in'
        } ${rOuter}`}
        style={{
          background: panelBg,
          borderColor: isSharpMetro ? '#00ADEF' : `${accentHex}5C`,
          boxShadow: `0 32px 110px rgba(0,0,0,0.94), 0 0 64px ${accentHex}24, inset 0 1px 0 rgba(255,255,255,0.16)`,
        }}
      >
        {/* Subtle Architectural Dot-Grid + Animated Horizon Sheen + Cursor Reveal Light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.1]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-56 rounded-full blur-3xl transition-colors duration-500 ${
            reducedMotion ? 'opacity-20' : 'about4-horizon'
          }`}
          style={{ background: accentHex }}
        />
        {isAeroEra && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/[0.1] to-transparent"
          />
        )}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(360px circle at var(--ab-mx, 50%) var(--ab-my, 12%), ${accentHex}16, transparent 70%)`,
            }}
          />
        )}

        {/* Top Specular Light Beam (3px #00ADEF bar in Win 8/8.1, 2px beam elsewhere) */}
        <div
          aria-hidden="true"
          className="sticky top-0 z-30 w-full shrink-0"
          style={{
            height: isSharpMetro ? 3 : 2,
            background: isSharpMetro
              ? '#00ADEF'
              : `linear-gradient(90deg, transparent 3%, ${accentHex} 28%, rgba(255,255,255,0.92) 50%, ${accentHex} 72%, transparent 97%)`,
            boxShadow: `0 0 14px ${accentHex}`,
          }}
        />

        {/* Fixed Single-Row Exhibition Header */}
        <header className="relative z-10 px-4 sm:px-6 pt-4 pb-4 border-b border-white/10 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-nowrap">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-b from-white/15 to-white/[0.03] border flex items-center justify-center shrink-0 ${rCard}`}
                style={{
                  borderColor: `${accentHex}66`,
                  boxShadow: `0 8px 24px ${accentHex}2C, inset 0 1px 0 rgba(255,255,255,0.28)`,
                }}
              >
                <EraWindowsLogo era={era} size={36} active />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-xl font-extrabold tracking-tight text-white leading-tight truncate">
                    {isFa ? CREATOR_META.museumNameFa : CREATOR_META.museumNameEn}
                  </h2>
                  {/* Metallic Collector's Edition Jewel Seal */}
                  <span
                    className={`relative overflow-hidden px-2.5 py-0.5 text-[10px] sm:text-[10.5px] font-bold border whitespace-nowrap ${rPill}`}
                    style={{
                      background: `linear-gradient(135deg, ${accentHex}38, rgba(15,23,42,0.85) 58%, rgba(255,255,255,0.14))`,
                      borderColor: `${accentHex}85`,
                      color: '#FFFFFF',
                      boxShadow: `inset 0 1px 0 rgba(255,255,255,0.35), 0 0 14px ${accentHex}28`,
                    }}
                  >
                    {!reducedMotion && (
                      <span
                        aria-hidden="true"
                        className="about4-seal-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                      />
                    )}
                    <span className="relative z-10">
                      {isFa ? CREATOR_META.versionTagFa : CREATOR_META.versionTagEn}
                    </span>
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 truncate">
                  {isFa
                    ? 'چهار دهه تکامل سیستم‌عامل ویندوز (۱۹۸۵ تا ۲۰۲۶) در مرورگر'
                    : 'Four decades of interactive Windows history (1985–2026) in your browser'}
                </p>
              </div>
            </div>

            {/* Locked Top-End Controls */}
            <div className="flex items-center gap-2 shrink-0" dir="ltr">
              <div className={`inline-flex bg-white/10 border border-white/15 p-0.5 text-[10.5px] ${rPill}`}>
                <button
                  type="button"
                  onClick={() => setLang('fa')}
                  className={`px-2.5 py-0.5 cursor-pointer transition-colors ${rPill} ${
                    isFa ? 'bg-sky-500 text-white font-semibold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  فارسی
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-0.5 cursor-pointer transition-colors ${rPill} ${
                    !isFa ? 'bg-sky-500 text-white font-semibold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  English
                </button>
              </div>

              <button
                type="button"
                data-testid="about-close-btn"
                onClick={onClose}
                aria-label="Close"
                className={`w-8 h-8 bg-white/10 hover:bg-rose-500/40 border border-white/15 text-slate-100 flex items-center justify-center cursor-pointer transition-colors shrink-0 ${rPill}`}
              >
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
                  <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
                </svg>
              </button>
            </div>
          </div>

          {/* 6-Card Jewel Telemetry Strip (RTL-Safe `dir="ltr"` Gradient Numerals!) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {telemetryCards.map((stat) => (
              <div
                key={stat.label}
                className={`px-2.5 py-2 bg-white/[0.05] hover:bg-white/[0.08] border border-white/14 hover:border-white/28 flex flex-col gap-1 min-w-0 transition-all ${
                  reducedMotion ? '' : 'hover:-translate-y-[1.5px]'
                } ${rCard}`}
                style={{ boxShadow: `inset 0 1px 0 rgba(255,255,255,0.14)` }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`w-6 h-6 border flex items-center justify-center shrink-0 ${rBtn}`}
                    style={{
                      background: `${stat.color}22`,
                      borderColor: `${stat.color}55`,
                    }}
                  >
                    <StatMedallionIcon kind={stat.icon} color={stat.color} />
                  </span>
                  <span
                    dir="ltr"
                    className="inline-block text-sm sm:text-[15px] font-extrabold tabular-nums leading-none bg-clip-text text-transparent"
                    style={{
                      backgroundImage: `linear-gradient(135deg, #FFFFFF 0%, ${stat.color} 78%)`,
                    }}
                  >
                    {stat.value}
                  </span>
                </div>
                <div className="text-[10px] text-slate-300 leading-snug">{stat.label}</div>
              </div>
            ))}
          </div>
        </header>

        <div className="relative z-10 p-4 sm:p-6 space-y-5">
          {/* Holographic Live AI Orchestrator Circuit with Authentic Official Logos */}
          <section
            className={`p-4 sm:p-5 bg-gradient-to-b from-slate-900/75 to-[#070B14]/92 border border-white/12 space-y-3 ${rOuter}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                {isFa ? 'معماری مهندسی و ارکستراسیون هوش مصنوعی' : 'Orchestrator Architecture Blueprint'}
              </div>
              <span className="text-[10.5px] text-slate-400">
                {isFa
                  ? 'روی هاب، هر موتور یا تکنیک کلیک کنید تا مسیر مدار قفل شود'
                  : 'Click the hub, any engine, or any pillar to lock its circuit'}
              </span>
            </div>

            <div className="space-y-0">
              {/* Row A: Centered Google Antigravity Hub Button */}
              <div className="relative z-10 flex justify-center">
                <button
                  type="button"
                  data-testid="about-hub-btn"
                  onClick={handleHubSync}
                  className={`relative inline-flex items-center gap-3 px-4 py-2.5 bg-indigo-500/16 hover:bg-indigo-500/26 border border-indigo-400/55 hover:border-indigo-300/85 shadow-[0_0_30px_rgba(99,102,241,0.26)] cursor-pointer transition-all text-start ${rOuter}`}
                  title={isFa ? 'کلیک کنید تا همه موتورها همگام شوند' : 'Click to run synchronized 3-engine pulse'}
                >
                  <span
                    className={`relative flex items-center justify-center w-10 h-10 bg-gradient-to-br from-sky-400/25 via-indigo-500/30 to-slate-950/90 border border-sky-300/55 shrink-0 ${rCard}`}
                    style={{ boxShadow: '0 0 18px rgba(96,205,255,0.3), inset 0 1px 0 rgba(255,255,255,0.3)' }}
                  >
                    {!reducedMotion && (
                      <span className={`about4-pulse-ring absolute inset-0 border border-sky-300/70 ${rCard}`} />
                    )}
                    <AntigravityOfficialLogo size={24} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-extrabold text-white">
                        {CREATOR_META.ideEnvironment} · Orchestrator Mode
                      </span>
                      {syncingAll && (
                        <span className={`px-2 py-0.5 bg-emerald-500/25 border border-emerald-400/55 text-emerald-200 text-[9.5px] font-bold ${rPill}`}>
                          {isFa ? 'همگام‌سازی سه‌موتوره · ۳/۳' : 'Pipeline Synced · 3/3'}
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-indigo-200/85">
                      {isFa
                        ? 'پایپلاین چندفازی کنترل‌شده با قفل فایل‌های مجاز'
                        : 'Allowlist-Locked Multi-Phase Surgical Pipeline'}
                    </div>
                  </div>
                </button>
              </div>

              {/* Row B: Dedicated Vertical SVG Circuit Lane (Color-Matched Wires in EN & FA!) */}
              <div dir="ltr" className="hidden sm:block relative w-full h-[64px] pointer-events-none">
                <svg viewBox="0 0 720 64" preserveAspectRatio="none" className="w-full h-full overflow-visible" aria-hidden="true">
                  <defs>
                    <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
                      <feGaussianBlur stdDeviation="2.8" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {CREATOR_META.aiModels.map((model) => {
                    const wireColor = ENGINE_WIRE_COLORS[model.id];
                    const tx = targetXMap[model.id];
                    const pathId = `orch45Path-${uid}-${model.id}`;
                    const pathD = `M 360 6 C 360 36, ${tx} 26, ${tx} 58`;
                    const active = isModelActive(model.id);

                    return (
                      <g key={model.id}>
                        <path
                          id={pathId}
                          d={pathD}
                          fill="none"
                          stroke={wireColor}
                          strokeWidth={active ? 2.9 : 1.6}
                          strokeOpacity={anyHighlight ? (active ? 0.98 : 0.16) : 0.5}
                          strokeLinecap="round"
                          filter={active ? `url(#${glowFilterId})` : undefined}
                        />
                        {!reducedMotion && (
                          <path
                            d={pathD}
                            fill="none"
                            stroke={active ? '#FFFFFF' : wireColor}
                            strokeWidth={active ? 1.8 : 1.15}
                            strokeDasharray="6 12"
                            strokeOpacity={anyHighlight ? (active ? 0.92 : 0.14) : 0.62}
                            className="about4-dash-flow"
                            style={{ animationDuration: active ? '0.85s' : '1.65s' }}
                          />
                        )}
                        {!reducedMotion && (
                          <circle
                            r={active ? 3.9 : 2.5}
                            fill={active ? '#FFFFFF' : wireColor}
                            opacity={anyHighlight ? (active ? 1 : 0.14) : 0.82}
                            filter={active ? `url(#${glowFilterId})` : undefined}
                          >
                            <animateMotion
                              dur={active ? '1.1s' : '2.7s'}
                              repeatCount="indefinite"
                              begin={model.id === 'opus' ? '0s' : model.id === 'neon' ? '0.4s' : '0.8s'}
                            >
                              <mpath href={`#${pathId}`} />
                            </animateMotion>
                          </circle>
                        )}
                        <circle
                          cx={tx}
                          cy={58}
                          r={active ? 6 : 4.5}
                          fill="#070B14"
                          stroke={active ? wireColor : 'rgba(226,232,240,0.5)'}
                          strokeWidth={active ? 2 : 1.4}
                        />
                        <circle
                          cx={tx}
                          cy={58}
                          r={active ? 2.5 : 1.8}
                          fill={wireColor}
                          opacity={anyHighlight ? (active ? 1 : 0.25) : 0.88}
                        />
                      </g>
                    );
                  })}

                  <circle
                    cx={360}
                    cy={6}
                    r={syncingAll ? 5.6 : 4.4}
                    fill="#0F172A"
                    stroke={syncingAll ? '#38BDF8' : '#818CF8'}
                    strokeWidth="1.8"
                  />
                  <circle cx={360} cy={6} r="2" fill={syncingAll ? '#38BDF8' : '#E0E7FF'} />
                </svg>
              </div>

              <div className="sm:hidden h-3 flex justify-center" aria-hidden="true">
                <span className="w-[2px] h-full bg-gradient-to-b from-indigo-400/70 to-sky-400/40" />
              </div>

              {/* Row C: 3 Interactive AI Engine Cards with 40x40 Authentic Official Brand Medallions */}
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {CREATOR_META.aiModels.map((model) => {
                  const wireColor = ENGINE_WIRE_COLORS[model.id];
                  const active = isModelActive(model.id);
                  const isLocked = lockedModel === model.id;
                  const badgeText = syncingAll
                    ? isFa ? 'همگام' : 'SYNCED'
                    : isLocked
                      ? isFa ? 'انتخاب‌شده' : 'SELECTED'
                      : isFa ? 'موتور فعال' : 'ACTIVE ENGINE';

                  return (
                    <button
                      key={model.id}
                      type="button"
                      data-testid={`about-engine-${model.id}`}
                      aria-pressed={isLocked}
                      onMouseEnter={() => setHoveredModel(model.id)}
                      onMouseLeave={() => setHoveredModel(null)}
                      onMouseMove={(e) => {
                        if (reducedMotion) return;
                        const r = e.currentTarget.getBoundingClientRect();
                        e.currentTarget.style.setProperty('--mx', `${Math.round(e.clientX - r.left)}px`);
                        e.currentTarget.style.setProperty('--my', `${Math.round(e.clientY - r.top)}px`);
                      }}
                      onClick={() => {
                        setSyncingAll(false);
                        setLockedTechId(null);
                        setLockedModel((cur) => (cur === model.id ? null : model.id));
                      }}
                      className={`relative overflow-hidden p-3.5 bg-black/52 border text-start transition-all duration-200 cursor-pointer ${rCard}`}
                      style={{
                        borderColor: active ? wireColor : 'rgba(255,255,255,0.12)',
                        boxShadow: active ? `0 0 24px ${wireColor}36` : undefined,
                        transform: active && !reducedMotion ? 'translateY(-2px)' : undefined,
                        opacity: anyHighlight && !active ? 0.58 : 1,
                      }}
                    >
                      {!reducedMotion && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-200"
                          style={{
                            background: `radial-gradient(120px circle at var(--mx, 50%) var(--my, 50%), ${wireColor}24, transparent 70%)`,
                          }}
                        />
                      )}
                      <div className="relative z-10 flex items-center gap-3">
                        <EngineBrandMedallion id={model.id} active={active} sharp={isSharpMetro} />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-[13px] font-bold text-white truncate">{model.name}</div>
                          <div className="text-[9.5px] font-semibold opacity-95" style={{ color: wireColor }}>
                            {badgeText}
                          </div>
                        </div>
                      </div>
                      <p className="relative z-10 mt-2 text-[11px] text-slate-300 leading-relaxed">
                        {isFa ? model.roleFa : model.roleEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Upgraded Live Inspector Bar */}
            <div
              data-testid="about-inspector"
              className={`relative overflow-hidden min-h-[60px] px-3.5 py-2.5 bg-black/52 border border-white/12 flex flex-wrap items-center justify-between gap-2 ${rCard}`}
            >
              {syncingAll ? (
                <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                  <span className="inline-flex items-center gap-2 text-[11px] font-bold text-emerald-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    <span>{isFa ? 'همگام‌سازی سه‌موتوره فعال:' : 'All-Engine Sync Active:'}</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-200" dir="ltr">
                    {['Allowlist-Locked', '->', 'TSC 0 Errors', '->', 'Vite Build', '->', 'Verified'].map((step, i) => (
                      <span
                        key={i}
                        className={
                          step === '->'
                            ? 'text-sky-400 font-bold'
                            : `px-2 py-0.5 bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 ${rBtn}`
                        }
                      >
                        {step === '->' ? '→' : step}
                      </span>
                    ))}
                  </div>
                </div>
              ) : focusedModel ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <EngineBrandMedallion id={focusedModel.id} active compact sharp={isSharpMetro} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-white truncate">
                        <span>{focusedModel.name}</span>
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{
                            background: ENGINE_WIRE_COLORS[focusedModel.id],
                            boxShadow: `0 0 8px ${ENGINE_WIRE_COLORS[focusedModel.id]}`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {isFa ? focusedModel.roleFa : focusedModel.roleEn}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(isFa ? focusedModel.chipsFa : focusedModel.chipsEn).map((chip) => (
                      <span
                        key={chip}
                        className={`px-2 py-0.5 text-[10px] font-semibold border ${rPill}`}
                        style={{
                          background: `${ENGINE_WIRE_COLORS[focusedModel.id]}1E`,
                          borderColor: `${ENGINE_WIRE_COLORS[focusedModel.id]}55`,
                          color: ENGINE_WIRE_COLORS[focusedModel.id],
                        }}
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[2px] opacity-85"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${ENGINE_WIRE_COLORS[focusedModel.id]}, transparent)`,
                    }}
                  />
                </>
              ) : activeTech ? (
                <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-bold text-indigo-200">
                      {isFa ? activeTech.labelFa : activeTech.labelEn}:{' '}
                    </span>
                    <span className="text-[11px] text-slate-300 leading-relaxed">
                      {isFa ? activeTech.descFa : activeTech.descEn}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 text-[10px] font-mono bg-indigo-500/20 border border-indigo-400/40 text-sky-200 shrink-0 ${rPill}`}>
                    {activeTech.engines.length}/3 {isFa ? 'موتور' : 'engines'}
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 w-full text-[11px]">
                  <span className="text-slate-400">
                    {isFa
                      ? 'برای مشاهده نقش مهندسی، روی یکی از موتورها یا ۸ تکنیک فنی زیر کلیک کنید.'
                      : 'Select any AI engine or one of the 8 engineering pillars below to inspect its role.'}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-white/[0.05] border border-white/15 text-[10px] font-mono text-sky-200 ${rPill}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
                    <span>{isFa ? 'خط لوله ۳موتوره' : '3-Engine Pipeline'}</span>
                  </span>
                </div>
              )}
            </div>

            {/* 8 Clickable Engineering Technique Pills */}
            <div className="pt-2 border-t border-white/10">
              <div className="flex flex-wrap gap-1.5" data-testid="about-tech-pills">
                {BLUEPRINT_TECHNIQUES.map((tech) => {
                  const isActive = activeTechId === tech.id;
                  return (
                    <button
                      key={tech.id}
                      type="button"
                      aria-pressed={lockedTechId === tech.id}
                      onMouseEnter={() => setHoveredTechId(tech.id)}
                      onMouseLeave={() => setHoveredTechId(null)}
                      onClick={() => {
                        setSyncingAll(false);
                        setLockedModel(null);
                        setLockedTechId((cur) => (cur === tech.id ? null : tech.id));
                      }}
                      className={`px-2.5 py-1 border text-[10px] sm:text-[10.5px] font-semibold cursor-pointer transition-all ${rPill} ${
                        isActive
                          ? 'bg-indigo-500/32 border-indigo-300/80 text-white shadow-[0_0_12px_rgba(99,102,241,0.3)]'
                          : 'bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-400/28 text-indigo-200'
                      }`}
                    >
                      {isFa ? tech.labelFa : tech.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Interactive 3-Tab Museum Architecture Telemetry (Build 3.0 moved cleanly into Header!) */}
          <section className={`p-4 bg-white/[0.03] border border-white/12 space-y-3 ${rOuter}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                  {isFa ? 'تله‌متری معماری موزه' : 'Museum Architecture Telemetry'}
                </div>
                <span
                  dir="ltr"
                  className={`px-2 py-0.5 bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-[9.5px] font-mono font-semibold shrink-0 ${rPill}`}
                >
                  Build 3.0 · Open Source
                </span>
              </div>

              <div
                data-testid="about-telemetry-tabs"
                className={`inline-flex p-0.5 bg-black/45 border border-white/15 gap-0.5 flex-wrap ${rBtn}`}
              >
                {(
                  [
                    { id: 'stack' as TelemetryTabId, en: 'Tech Stack', fa: 'پشته فناوری' },
                    { id: 'inside' as TelemetryTabId, en: "What's Inside", fa: 'درون موزه' },
                    { id: 'philosophy' as TelemetryTabId, en: 'Zero-Asset Philosophy', fa: 'فلسفه صفر-فایل' },
                  ] as const
                ).map((t) => {
                  const active = telemetryTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      data-testid={`about-tab-${t.id}`}
                      onClick={() => setTelemetryTab(t.id)}
                      className={`px-2.5 py-1 text-[10.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${rBtn} ${
                        active ? 'text-white' : 'text-slate-300 hover:text-white'
                      }`}
                      style={
                        active
                          ? { background: `${accentHex}34`, border: `1px solid ${accentHex}75` }
                          : { border: '1px solid transparent' }
                      }
                    >
                      {isFa ? t.fa : t.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {telemetryTab === 'stack' && (
              <div dir="ltr" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CREATOR_META.techStack.map((tech, idx) => {
                  const tc = TECH_COLORS[idx % TECH_COLORS.length];
                  return (
                    <div
                      key={tech}
                      className={`flex items-center gap-2.5 px-2.5 py-2 bg-black/40 hover:bg-white/[0.06] border border-white/12 hover:border-white/28 transition-all ${rCard}`}
                      style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)' }}
                    >
                      <span
                        className={`w-7 h-7 border flex items-center justify-center shrink-0 ${rBtn}`}
                        style={{
                          background: `${tc}1C`,
                          borderColor: `${tc}4D`,
                        }}
                      >
                        <TechStackIcon name={tech} color={tc} size={16} />
                      </span>
                      <span className="text-[10.5px] font-mono font-semibold text-slate-100 leading-tight break-words">
                        {tech}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {telemetryTab === 'inside' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {insideHighlights.map((item) => (
                  <div
                    key={item.title}
                    className={`p-2.5 bg-black/38 border border-white/10 space-y-1 ${rCard}`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ background: item.color }}
                      />
                      <span className="truncate">{item.title}</span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {telemetryTab === 'philosophy' && (
              <div className={`p-3.5 bg-black/38 border border-emerald-400/25 flex flex-col sm:flex-row items-start sm:items-center gap-3 ${rCard}`}>
                <span
                  className={`w-10 h-10 bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center shrink-0 ${rCard}`}
                >
                  <StatMedallionIcon kind="shield" color="#34D399" />
                </span>
                <p className="text-[11.5px] text-slate-200 leading-relaxed">
                  {isFa
                    ? 'در ساخت کل این موزه، حتی یک فایل تصویر PNG خارجی، یک فایل صوتی MP3 یا یک API سمت سرور به کار نرفته است. تمام والپیپرها، آیکون‌های وکتوری ۹ نسل، تخته‌های سه‌بعدی بازی‌ها، زنگ‌های شروع چندصدایی، ترک‌های MIDI و سینمای زنده ۶۰ فریم همگی مستقیماً در مرورگر و با کد خالص TypeScript / Canvas / SVG / Web Audio تولید می‌شوند.'
                    : 'Zero external PNG images, zero external MP3 audio files, and zero backend APIs power this entire museum. Every wallpaper, 9-era SVG icon, 3D game board, polyphonic startup chime, MIDI synth track, and 60fps living desktop cinema is procedurally synthesized live inside your browser from pure TypeScript, Canvas, SVG, and Web Audio code.'}
                </p>
              </div>
            )}
          </section>

          {/* Gallery-Grade Creator's Manifesto & Handle-Only Social Cards (STRICTLY inside AboutModal!) */}
          <section
            className={`group relative overflow-hidden p-4 sm:p-5 bg-gradient-to-br from-white/[0.075] via-white/[0.03] to-sky-500/[0.06] border border-white/20 space-y-4 shadow-xl ${rOuter}`}
          >
            {/* Top Metallic Accent Hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 h-[1.5px]"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.7), rgba(255,255,255,0.65), rgba(56,189,248,0.7), transparent)',
              }}
            />
            {!reducedMotion && (
              <div
                aria-hidden="true"
                className="about4-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/12 to-transparent -translate-x-[140%]"
              />
            )}

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                  {isFa ? 'یادداشت سازنده و اعتبارنامه' : "Creator's Manifesto & Credits"}
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-white">
                  {isFa ? CREATOR_META.creatorNameFa : CREATOR_META.creatorNameEn}
                </h3>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {disciplineTags.map((tag) => (
                    <span
                      key={tag}
                      className={`px-2 py-0.5 bg-white/[0.06] border border-white/15 text-[10px] font-semibold text-sky-200 ${rPill}`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                data-testid="about-copy-summary-btn"
                onClick={() => void handleCopySummary()}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-[10.5px] font-semibold cursor-pointer transition-all shrink-0 ${rBtn} ${
                  copiedSummary
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100'
                    : 'bg-white/[0.08] hover:bg-white/[0.16] border-white/20 text-slate-100'
                }`}
              >
                {copiedSummary ? (
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2.5 8.5L6.2 12.2 13.5 4.2" />
                  </svg>
                ) : (
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="5" y="5" width="8.5" height="8.5" rx="1.4" />
                    <path d="M10.5 5V3.4A1.4 1.4 0 0 0 9.1 2H3.4A1.4 1.4 0 0 0 2 3.4v5.7a1.4 1.4 0 0 0 1.4 1.4H5" />
                  </svg>
                )}
                <span>
                  {copiedSummary
                    ? isFa ? 'کپی شد!' : 'Copied!'
                    : isFa ? 'کپی خلاصه پروژه' : 'Copy Project Summary'}
                </span>
              </button>
            </div>

            <div className="relative z-10 space-y-2 text-[11.5px] sm:text-xs text-slate-200 leading-relaxed">
              {isFa ? (
                <>
                  <p>
                    این پروژه توسط <strong>حسین اسلامی</strong> (کارشناسی ارشد مهندسی صنایع) با یک هدف روشن ساخته شده است: زنده کردن بیش از ۴۰ سال تاریخ سیستم‌عامل ویندوز (۱۹۸۵ تا ۲۰۲۶) برای نسلی که شاید هرگز ویندوز ۱.۰ تا ویستا را از نزدیک ندیده باشد، و در عین حال بازآفرینی دقیق خاطرات برای علاقه‌مندان کلاسیک.
                  </p>
                  <p className="text-slate-300">
                    در معماری این موزه، تفکر سیستمی مهندسی صنایع با معماری پرامپت ساخت‌یافته، رویکرد Vibe Coding و ارکستراسیون چندمدلی هوش مصنوعی در حالت Antigravity Orchestrator ترکیب شده است. خروجی این فرآیند مجموعه‌ای کاملاً یکپارچه شامل فایل‌سیستم مشترک ماندگار (C: تا G:)، کتابخانه رسانه IndexedDB با پارسر خالص ID3، سنتز صوتی ۱۰ نسلی Web Audio DSP، گرافیک ۶۰ فریم High-DPI Canvas/SVG، پشته پنجره واحد و پشتیبانی هم‌زمان فارسی و انگلیسی (RTL/LTR) بدون حتی یک فایل خارجی است.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Created by <strong>Hossein Eslami</strong> (M.Sc. in Industrial Engineering) with a single vision: to bring 40+ years of Windows history (1985–2026) vividly to life for visitors who never experienced earlier generations firsthand, while faithfully preserving nostalgic details for longtime enthusiasts.
                  </p>
                  <p className="text-slate-300">
                    Built by combining Industrial Engineering systems thinking with structured Prompt Architecture, Vibe Coding, and multi-model AI orchestration inside Antigravity Orchestrator Mode. The result unites a shared persistent VFS (C:–G:), an IndexedDB media library with pure-TypeScript ID3 parsing, 10-era Web Audio DSP synthesis, 60fps High-DPI Canvas and procedural SVG rendering, a unified window stack, and seamless bilingual RTL/LTR architecture — all with zero external assets.
                  </p>
                </>
              )}
            </div>

            {/* Glowing Handle-Only Social Cards (ZERO visible raw URLs!) */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3" dir="ltr">
              <a
                href={CREATOR_META.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-3 p-3 bg-[#0A66C2]/18 hover:bg-[#0A66C2]/32 border border-[#0A66C2]/55 hover:shadow-[0_0_24px_rgba(10,102,194,0.42)] transition-all ${rCard}`}
              >
                <span className={`w-10 h-10 bg-[#0A66C2] text-white flex items-center justify-center shrink-0 shadow ${rBtn}`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-white flex items-center justify-between gap-2">
                    <span>{CREATOR_META.linkedinLabel}</span>
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#7DD3FC" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5.5 10.5L11 5M6.5 5H11v4.5" />
                    </svg>
                  </div>
                  <div className="text-[11px] text-sky-200/80">
                    {isFa ? CREATOR_META.linkedinPlatformFa : CREATOR_META.linkedinPlatformEn}
                  </div>
                </div>
              </a>

              <a
                href={CREATOR_META.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-3 p-3 bg-white/[0.07] hover:bg-white/[0.15] border border-white/25 hover:shadow-[0_0_24px_rgba(255,255,255,0.18)] transition-all ${rCard}`}
              >
                <span className={`w-10 h-10 bg-slate-900 border border-white/25 text-white flex items-center justify-center shrink-0 shadow ${rBtn}`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-white flex items-center justify-between gap-2">
                    <span className="font-mono">{CREATOR_META.githubHandle}</span>
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#CBD5E1" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5.5 10.5L11 5M6.5 5H11v4.5" />
                    </svg>
                  </div>
                  <div className="text-[11px] text-slate-300/80">
                    {isFa ? CREATOR_META.githubPlatformFa : CREATOR_META.githubPlatformEn}
                  </div>
                </div>
              </a>
            </div>
          </section>

          {/* Official Microsoft Copyright & Non-Affiliation Legal Plaque */}
          <section
            data-testid="about-microsoft-copyright"
            className={`p-3.5 sm:p-4 bg-black/45 border border-white/14 flex flex-col sm:flex-row items-start sm:items-center gap-3 ${rOuter}`}
          >
            <div
              className={`w-11 h-11 bg-white/[0.06] border border-white/18 flex items-center justify-center shrink-0 ${rCard}`}
              style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16)' }}
            >
              <MicrosoftOfficialLogo size={24} />
            </div>
            <p className="text-[10.5px] sm:text-[11px] text-slate-300 leading-relaxed">
              {isFa
                ? 'حق نشر و سلب مسئولیت مایکروسافت (Microsoft®) — نام‌های تجاری Microsoft و Windows، تمامی لوگوها، صداهای سیستمی، طراحی‌های بصری و علائم تجاری ویندوز متعلق به شرکت Microsoft Corporation بوده و کلیه حقوق آن برای مایکروسافت محفوظ است (© Microsoft Corporation. All rights reserved.). پروژه «موزه ویندوز · نسخه کلکسیونی» یک شبیه‌سازی تعاملی، مستقل، غیرتجاری و متن‌باز با هدف آموزشی و زنده نگه داشتن تاریخ رایانش است و هیچ‌گونه وابستگی یا تأیید رسمی از سوی شرکت مایکروسافت ندارد.'
                : "Microsoft® & Windows® Copyright Notice — Microsoft, Windows, and all Windows logos, system chimes, visual designs, and trademarks are the exclusive property and registered trademarks of Microsoft Corporation (© Microsoft Corporation. All rights reserved.). Windows Museum · Collector's Edition is an independent, non-commercial, open-source educational & historical simulation created purely as a nostalgic tribute, with no affiliation, sponsorship, or endorsement by Microsoft Corporation."}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
