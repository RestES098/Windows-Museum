import React, { useEffect, useRef, useState } from 'react';
import { EraWindowsLogo } from '../components/EraWindowsLogos';
import { ACHIEVEMENT_DEFS, useRealismStore } from '../components/realismStore';
import { CREATOR_META } from '../config/creatorMeta';
import { saveUserProfile, useUserProfile } from '../data/eraAvatars';
import { ERA_MUSEUM_META } from '../data/featureRegistry';
import { useEraSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { ERA_ORDER, type EraId } from '../kernel/types';
import {
  COLLECTOR_CARD_HEIGHT,
  COLLECTOR_CARD_WIDTH,
  downloadEraCollectorCard,
  getCollectorCardLabel,
  renderCollectorCardToCanvas,
} from './CollectorCardExporter';

export interface CollectorCardStudioModalProps {
  open: boolean;
  initialEra?: EraId;
  win9xEdition: '95' | '98';
  onChangeWin9xEdition: (ed: '95' | '98') => void;
  win8Edition: '8' | '8.1';
  onChangeWin8Edition: (ed: '8' | '8.1') => void;
  onClose: () => void;
}

const STUDIO_Z = 12600;

export const CollectorCardStudioModal: React.FC<CollectorCardStudioModalProps> = ({
  open,
  initialEra,
  win9xEdition,
  onChangeWin9xEdition,
  win8Edition,
  onChangeWin8Edition,
  onClose,
}) => {
  const currentEra = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const unlockedCount = useRealismStore((s) => s.unlockedAchievements.length);
  const [xpVariant, setXpVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');
  const profile = useUserProfile();

  const [selectedEra, setSelectedEra] = useState<EraId>(initialEra ?? currentEra);
  const [draftName, setDraftName] = useState(profile.displayName);
  const [draftPc, setDraftPc] = useState(profile.computerName);
  const [draftBio, setDraftBio] = useState(profile.bio);
  const [downloadedToast, setDownloadedToast] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedEra(initialEra ?? currentEra);
    setDraftName(profile.displayName);
    setDraftPc(profile.computerName);
    setDraftBio(profile.bio);
    setDownloadedToast(false);
  }, [open, initialEra, currentEra, profile.displayName, profile.computerName, profile.bio]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Debounced live 1800×1125 Canvas render
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      if (!canvasRef.current) return;
      renderCollectorCardToCanvas(canvasRef.current, {
        era: selectedEra,
        win9xEdition,
        win8Edition,
        xpVariant:
          xpVariant === 'Olive Green' || xpVariant === 'Silver' ? xpVariant : 'Luna Blue',
        profile: {
          ...profile,
          displayName: draftName || 'Explorer',
          computerName: draftPc || 'RETRO-PC',
          bio: draftBio,
        },
        unlockedCount,
        totalAchievements: ACHIEVEMENT_DEFS.length,
        lang,
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, selectedEra, win9xEdition, win8Edition, xpVariant, profile, draftName, draftPc, draftBio, unlockedCount, lang]);

  if (!open) return null;

  const isFa = lang === 'fa';
  const meta = ERA_MUSEUM_META[selectedEra];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / Math.max(1, r.width);
    const py = (e.clientY - r.top) / Math.max(1, r.height);
    const rotY = (px - 0.5) * 12; // ±6deg
    const rotX = (0.5 - py) * 12; // ±6deg
    el.style.setProperty('--rx', `${rotX.toFixed(2)}deg`);
    el.style.setProperty('--ry', `${rotY.toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--sheen-op', '1');
  };

  const handleMouseLeave = () => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--sheen-op', '0');
  };

  const handleDownload = () => {
    const saved = saveUserProfile({
      displayName: draftName,
      computerName: draftPc,
      bio: draftBio,
    });
    downloadEraCollectorCard({
      era: selectedEra,
      win9xEdition,
      win8Edition,
      xpVariant:
        xpVariant === 'Olive Green' || xpVariant === 'Silver' ? xpVariant : 'Luna Blue',
      profile: saved,
      unlockedCount,
      totalAchievements: ACHIEVEMENT_DEFS.length,
      lang,
    });
    setDownloadedToast(true);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setDownloadedToast(false), 2600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFa ? 'استودیو کارت کلکسیونی موزه ویندوز' : 'Collector Card Live Studio'}
      data-testid="collector-card-studio"
      data-std-cursor="true"
      dir={isFa ? 'rtl' : 'ltr'}
      onClick={onClose}
      className="fixed inset-0 flex items-center justify-center p-2.5 sm:p-5 bg-black/85 backdrop-blur-xl"
      style={{
        zIndex: STUDIO_Z,
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, Segoe UI, system-ui, sans-serif'
          : 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl max-h-[93vh] overflow-y-auto rounded-2xl bg-[#070B14]/98 text-slate-100 border shadow-[0_32px_100px_rgba(0,0,0,0.95)]"
        style={{
          borderColor: `${meta.accentHex}60`,
          boxShadow: `0 32px 100px rgba(0,0,0,0.95), 0 0 55px ${meta.accentHex}24`,
        }}
      >
        <div
          aria-hidden="true"
          className="h-1 w-full"
          style={{
            background: `linear-gradient(90deg, transparent, ${meta.accentHex}, transparent)`,
          }}
        />

        {/* Header */}
        <header className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="p-1.5 rounded-xl bg-white/[0.06] border shrink-0"
              style={{ borderColor: `${meta.accentHex}55` }}
            >
              <EraWindowsLogo era={selectedEra} size={28} active />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-lg font-extrabold text-white truncate">
                  {isFa ? 'استودیو سه‌بعدی کارت کلکسیونی' : '3D Collector Card Studio'}
                </h2>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                  style={{
                    background: `${meta.accentHex}22`,
                    borderColor: `${meta.accentHex}60`,
                    color: meta.accentHex,
                  }}
                >
                  {isFa ? CREATOR_META.editionBadgeFa : CREATOR_META.editionBadgeEn}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {getCollectorCardLabel(selectedEra, lang, win9xEdition, win8Edition)} • 1800×1125 PNG
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-rose-500/40 border border-white/15 text-slate-100 flex items-center justify-center cursor-pointer transition-colors"
          >
            ×
          </button>
        </header>

        {/* 9-Era Switcher Strip */}
        <div className="px-5 py-2.5 border-b border-white/10 bg-black/35 overflow-x-auto" dir="ltr">
          <div className="flex items-center justify-between gap-1.5 min-w-[660px]">
            {ERA_ORDER.map((id) => {
              const item = ERA_MUSEUM_META[id];
              const active = id === selectedEra;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedEra(id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border cursor-pointer transition-all shrink-0 ${
                    active ? 'text-white scale-[1.03]' : 'bg-white/[0.04] text-slate-300 border-white/10 hover:text-white hover:bg-white/[0.09]'
                  }`}
                  style={
                    active
                      ? {
                          background: `linear-gradient(135deg, ${item.accentHex}38, rgba(15,23,42,0.95))`,
                          borderColor: item.accentHex,
                          boxShadow: `0 0 14px ${item.accentHex}40`,
                        }
                      : undefined
                  }
                >
                  <EraWindowsLogo era={id} size={16} active={active} />
                  <span className="text-[11px] font-bold">{item.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Studio Split: 3D Tilt Live Canvas Stage + Quick Controls */}
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Interactive 3D-Tilt Card Preview */}
          <div
            className="lg:col-span-8 flex flex-col items-center gap-2.5"
            style={{ perspective: '1200px' }}
          >
            <div
              ref={stageRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              className="relative w-full rounded-2xl overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.85)] border border-white/20 transition-transform duration-150 ease-out"
              style={{
                aspectRatio: `${COLLECTOR_CARD_WIDTH} / ${COLLECTOR_CARD_HEIGHT}`,
                transform: 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))',
                transformStyle: 'preserve-3d',
              }}
            >
              <canvas
                ref={canvasRef}
                width={COLLECTOR_CARD_WIDTH}
                height={COLLECTOR_CARD_HEIGHT}
                className="w-full h-full block"
              />
              {/* Holographic Mouse-Driven Sheen Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                style={{
                  opacity: 'var(--sheen-op, 0)',
                  background:
                    'radial-gradient(420px circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.22), rgba(96,205,255,0.08) 38%, transparent 70%)',
                  mixBlendMode: 'screen',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-[10.5px] text-slate-400">
              <span>
                {isFa
                  ? 'ماوس را روی کارت حرکت دهید تا زاویه سه‌بعدی و درخشش هولوگرافیک را ببینید'
                  : 'Move cursor over the card for live 3D tilt & holographic sheen'}
              </span>
            </div>
          </div>

          {/* Live Edit Panel */}
          <div className="lg:col-span-4 flex flex-col gap-3 p-4 rounded-2xl bg-white/[0.04] border border-white/12">
            {/* Sub-Edition / Luna Theme Quick Switches */}
            {selectedEra === '95' && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-300">
                  {isFa ? 'نسخه:' : 'Edition:'}
                </span>
                <div dir="ltr" className="inline-flex rounded-lg bg-black/50 border border-white/15 p-0.5 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() => onChangeWin9xEdition('95')}
                    className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                      win9xEdition === '95' ? 'bg-slate-200 text-slate-950 font-bold' : 'text-slate-300'
                    }`}
                  >
                    Win 95
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeWin9xEdition('98')}
                    className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                      win9xEdition === '98' ? 'bg-sky-500 text-white font-bold' : 'text-slate-300'
                    }`}
                  >
                    Win 98 SE
                  </button>
                </div>
              </div>
            )}

            {selectedEra === '8' && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-300">
                  {isFa ? 'نسخه:' : 'Edition:'}
                </span>
                <div dir="ltr" className="inline-flex rounded-lg bg-black/50 border border-white/15 p-0.5 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() => onChangeWin8Edition('8')}
                    className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                      win8Edition === '8' ? 'bg-[#7C3AED] text-white font-bold' : 'text-slate-300'
                    }`}
                  >
                    8.0
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeWin8Edition('8.1')}
                    className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                      win8Edition === '8.1' ? 'bg-[#00ADEF] text-slate-950 font-bold' : 'text-slate-300'
                    }`}
                  >
                    8.1
                  </button>
                </div>
              </div>
            )}

            {selectedEra === 'xp' && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-300">
                  {isFa ? 'تم Luna:' : 'Luna Theme:'}
                </span>
                <div dir="ltr" className="inline-flex items-center gap-1.5">
                  {[
                    { id: 'Luna Blue', color: '#245DDA' },
                    { id: 'Olive Green', color: '#7B8D4B' },
                    { id: 'Silver', color: '#B4BAC9' },
                  ].map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setXpVariant(sw.id)}
                      className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                        xpVariant === sw.id ? 'scale-115 border-white ring-2 ring-white/50' : 'border-white/35 opacity-80'
                      }`}
                      style={{ background: sw.color }}
                      title={sw.id}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-300">
                {isFa ? 'نام نمایشی کلکسیونر:' : 'Display Name:'}
              </label>
              <input
                value={draftName}
                maxLength={24}
                onChange={(e) => {
                  setDraftName(e.target.value);
                  saveUserProfile({ displayName: e.target.value });
                }}
                className="w-full px-3 py-1.5 rounded-lg bg-black/45 border border-white/20 text-xs text-white outline-none focus:border-sky-400 select-text"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-300">
                {isFa ? 'نام کامپیوتر (Host):' : 'Computer Name:'}
              </label>
              <input
                value={draftPc}
                dir="ltr"
                maxLength={16}
                onChange={(e) => {
                  const up = e.target.value.toUpperCase();
                  setDraftPc(up);
                  saveUserProfile({ computerName: up });
                }}
                className="w-full px-3 py-1.5 rounded-lg bg-black/45 border border-white/20 text-xs font-mono text-white outline-none focus:border-sky-400 select-text"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-300">
                {isFa ? 'خاطره کوتاه از ویندوز:' : 'Favorite Windows Memory:'}
              </label>
              <textarea
                value={draftBio}
                rows={2}
                maxLength={74}
                onChange={(e) => {
                  setDraftBio(e.target.value);
                  saveUserProfile({ bio: e.target.value });
                }}
                placeholder={
                  isFa
                    ? 'مثلاً: شب‌های Winamp و صدای شروع ویندوز ۹۸...'
                    : 'e.g., Late-night Winamp & classic 98 chimes...'
                }
                className="w-full px-3 py-1.5 rounded-lg bg-black/45 border border-white/20 text-[11.5px] text-white outline-none focus:border-sky-400 resize-none select-text"
              />
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={handleDownload}
                className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-[13px] font-bold text-white cursor-pointer transition-all hover:brightness-110 hover:-translate-y-[1px] flex items-center justify-center gap-2"
                style={{
                  background: meta.gradientCss,
                  border: `1px solid ${meta.accentHex}`,
                  boxShadow: `0 6px 24px ${meta.accentHex}45`,
                }}
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 2.2v7.8M5 7.4l3 3 3-3M2.8 13.2h10.4" />
                </svg>
                <span>
                  {isFa
                    ? 'دانلود کارت کلکسیونی با کیفیت بالا'
                    : 'Download Collector Card (PNG · 1800×1125)'}
                </span>
              </button>

              {downloadedToast && (
                <div className="text-center text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 rounded-lg py-1.5">
                  {isFa ? 'کارت کلکسیونی با موفقیت ذخیره شد' : 'Collector Card saved successfully'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
