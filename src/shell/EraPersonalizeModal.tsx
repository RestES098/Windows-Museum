import React, { useEffect, useState } from 'react';
import { type ScreensaverMode, type Win95Scheme, useRealismStore } from '../components/realismStore';
import { ERA_THEME_VARIANTS } from '../eras';
import { ERA_WALLPAPERS, EraWallpaperPreview } from '../eras/wallpapers';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { downloadWallpaperPng } from '../system/nostalgiaExporter';

const AERO_SWATCHES = [
  { name: 'Sky', fa: 'آبی آسمانی', color: '#1E88E5' },
  { name: 'Twilight', fa: 'نیلی غروب', color: '#4F46E5' },
  { name: 'Leaf', fa: 'سبز زمردی', color: '#10B981' },
  { name: 'Frost', fa: 'یخی نقره‌ای', color: '#94A3B8' },
  { name: 'Ruby', fa: 'یاقوتی', color: '#E11D48' },
  { name: 'Sun', fa: 'طلایی خورشید', color: '#F59E0B' },
  { name: 'Charcoal', fa: 'ذغالی دودی', color: '#334155' },
];

const FLUENT_ACCENTS = [
  '#0078D4',
  '#0099BC',
  '#7A7574',
  '#8764B8',
  '#E74856',
  '#10893E',
  '#F7630C',
  '#FFB900',
];

const WIN95_SCHEMES: { id: Win95Scheme; label: string; labelFa: string; title: string }[] = [
  { id: 'standard', label: 'Windows Standard', labelFa: 'استاندارد ویندوز', title: '#000080' },
  { id: 'rainy', label: 'Rainy Day', labelFa: 'روز بارانی', title: '#336699' },
  { id: 'high-contrast', label: 'High Contrast Black', labelFa: 'کنتراست بالای سیاه', title: '#800080' },
];

export const EraPersonalizeModal: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';

  const open = useRealismStore((s) => s.personalizeOpen);
  const setOpen = useRealismStore((s) => s.setPersonalizeOpen);
  const setMousePropsOpen = useRealismStore((s) => s.setMousePropsOpen);
  const screensaverMode = useRealismStore((s) => s.screensaverMode);
  const setScreensaverMode = useRealismStore((s) => s.setScreensaverMode);
  const openScreensaver = useRealismStore((s) => s.openScreensaver);
  const win95Scheme = useRealismStore((s) => s.win95Scheme);
  const setWin95Scheme = useRealismStore((s) => s.setWin95Scheme);
  const aeroGlassTint = useRealismStore((s) => s.aeroGlassTint);
  const setAeroGlassTint = useRealismStore((s) => s.setAeroGlassTint);
  const aeroGlassAlpha = useRealismStore((s) => s.aeroGlassAlpha);
  const setAeroGlassAlpha = useRealismStore((s) => s.setAeroGlassAlpha);
  const accentColor = useRealismStore((s) => s.accentColor);
  const setAccentColor = useRealismStore((s) => s.setAccentColor);
  const gadgetsVisible = useRealismStore((s) => s.gadgetsVisible);
  const setGadgetsVisible = useRealismStore((s) => s.setGadgetsVisible);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [activeWallpaper, setActiveWallpaper] = useEraSetting(era, 'ActiveWallpaper', 'default');
  const [, setCustomWallpaper] = useSimSetting<string>('CustomWallpaper', '');
  const [themeVariant, setThemeVariant] = useEraSetting(
    era,
    'ThemeVariant',
    ERA_THEME_VARIANTS[era][0] ?? 'Default',
  );
  const [darkMode, setDarkMode] = useSimSetting<number>('DarkMode', 0);
  const [aeroGlass, setAeroGlass] = useSimSetting<number>('EnableAeroGlass', 1);
  const [, setShowGadgetsReg] = useSimSetting<number>('ShowGadgets', 1);

  const [tab, setTab] = useState<'themes' | 'desktop' | 'screensaver' | 'appearance'>('desktop');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  const wallpapers = ERA_WALLPAPERS[era] ?? [];
  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';

  const selectWallpaper = (id: string) => {
    setCustomWallpaper('');
    setActiveWallpaper(id);
    try {
      localStorage.setItem(`wes.wallpaper.${era}`, id);
    } catch {
      /* storage unavailable */
    }
  };

  const toggleGadgets = () => {
    const next = !gadgetsVisible;
    setGadgetsVisible(next);
    setShowGadgetsReg(next ? 1 : 0);
  };

  const previewTitleColor =
    era === 'xp'
      ? themeVariant === 'Olive Green'
        ? '#6E8446'
        : themeVariant === 'Silver'
          ? '#9CA3AF'
          : '#0054E3'
      : WIN95_SCHEMES.find((s) => s.id === win95Scheme)?.title ?? '#000080';

  const previewTaskbarColor =
    era === 'xp'
      ? themeVariant === 'Olive Green'
        ? '#6E8446'
        : themeVariant === 'Silver'
          ? '#B7B8C4'
          : '#245EDC'
      : '#C0C0C0';

  // 1. Classic 1.0 / 3.1 / 95 / 98 / XP: Iconic Tabbed Display Properties with Live CRT Preview
  if (isClassic || isXP) {
    return (
      <div
        data-testid="era-personalize-dialog"
        dir={isFa ? 'rtl' : 'ltr'}
        className="fixed inset-0 bg-black/40 flex items-center justify-center p-2"
        style={{ zIndex: Z_LAYERS.flyout + 12 }}
        onPointerDown={() => setOpen(false)}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`w-[465px] max-w-[96vw] text-xs select-none ${
            isXP
              ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
              : 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
          }`}
        >
          <div
            className="flex items-center justify-between px-3 py-1.5 font-semibold text-white"
            style={{
              background: isXP
                ? themeVariant === 'Olive Green'
                  ? 'linear-gradient(180deg, #98AE72 0%, #6E8446 100%)'
                  : themeVariant === 'Silver'
                    ? 'linear-gradient(180deg, #D5D6E0 0%, #8E909F 100%)'
                    : 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                : previewTitleColor,
              color: isXP && themeVariant === 'Silver' ? '#111827' : '#FFFFFF',
            }}
          >
            <span>{isFa ? 'تنظیمات نمایش و تم (Display Properties)' : 'Display Properties'}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-5 h-5 flex items-center justify-center bg-red-600/85 hover:bg-red-600 text-white cursor-pointer rounded-xs"
            >
              ×
            </button>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Tabs */}
            <div className="flex border-b border-neutral-400 gap-1">
              {(
                [
                  ['themes', isFa ? 'تم‌ها' : 'Themes'],
                  ['desktop', isFa ? 'پس‌زمینه' : 'Desktop'],
                  ['screensaver', isFa ? 'محافظ صفحه' : 'Screen Saver'],
                  ['appearance', isFa ? 'ظاهر (Appearance)' : 'Appearance'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`px-2.5 py-1 rounded-t border border-b-0 cursor-pointer ${
                    tab === id
                      ? 'bg-white border-neutral-500 font-semibold -mb-px pb-1.5'
                      : 'bg-black/5 border-neutral-400 text-neutral-700 hover:bg-black/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Live Miniature CRT Monitor Preview */}
            <div className="flex flex-col items-center py-1">
              <div className="relative w-52 h-36 rounded-lg bg-[#D6D3CE] border-2 border-[#808080] p-2.5 shadow-inner flex flex-col items-center">
                <div className="relative w-full h-full border-2 border-[#404040] overflow-hidden flex flex-col justify-between bg-teal-900">
                  <div className="absolute inset-0">
                    <EraWallpaperPreview era={era} wallpaperId={activeWallpaper} variant={themeVariant} uid="crt" />
                  </div>
                  <div className="relative z-10 m-2 w-28 bg-white/95 border border-black/45 shadow text-[7px] text-black overflow-hidden">
                    <div
                      className="px-1.5 py-0.5 text-white font-bold flex items-center justify-between"
                      style={{ background: previewTitleColor }}
                    >
                      <span>{isXP ? 'My Computer' : 'Active Window'}</span>
                      <span>×</span>
                    </div>
                    <div className="p-1.5 text-neutral-600">{themeVariant}</div>
                  </div>
                  <div
                    className="relative z-10 h-3 w-full flex items-center px-1 border-t border-white/40"
                    style={{ background: previewTaskbarColor }}
                  >
                    <span
                      className="px-1.5 py-px text-[6px] font-bold text-white rounded-xs"
                      style={{
                        background: isXP
                          ? themeVariant === 'Olive Green'
                            ? '#DF7627'
                            : '#3C9D2F'
                          : '#808080',
                      }}
                    >
                      Start
                    </span>
                  </div>
                </div>
              </div>
              <div className="w-16 h-2.5 bg-[#A3A098] border-x border-b border-[#606060]" />
              <div className="w-24 h-1.5 bg-[#808080] rounded-b" />
            </div>

            {tab === 'desktop' && (
              <div className="space-y-2">
                <div className="font-semibold">
                  {isFa ? 'تصویر پس‌زمینه (Background):' : 'Background Wallpaper:'}
                </div>
                <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-0.5">
                  {wallpapers.map((wp) => {
                    const active = activeWallpaper === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => selectWallpaper(wp.id)}
                        className={`p-1 rounded border text-start cursor-pointer transition-all ${
                          active
                            ? 'border-[#0054E3] bg-[#316AC5]/15 ring-1 ring-[#0054E3]'
                            : 'border-neutral-400 bg-white/80 hover:bg-white'
                        }`}
                      >
                        <div className="h-12 w-full rounded-xs overflow-hidden border border-black/20 mb-1">
                          <EraWallpaperPreview era={era} wallpaperId={wp.id} variant={themeVariant} uid="dp" />
                        </div>
                        <div className="text-[10px] font-medium truncate">
                          {isFa ? (wp.labelFa ?? wp.label) : wp.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'themes' && (
              <div className="space-y-2">
                <div className="font-semibold">
                  {isFa ? 'طرح یا تم رنگی سیستم‌عامل:' : 'OS Color Scheme / Theme:'}
                </div>
                {isXP ? (
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'Luna Blue', fa: 'آبی لونا (اصلی)', dot: '#0054E3' },
                      { id: 'Olive Green', fa: 'سبز زیتونی', dot: '#6E8446' },
                      { id: 'Silver', fa: 'نقره‌ای متالیک', dot: '#9CA3AF' },
                    ].map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setThemeVariant(v.id);
                          if (v.id !== 'Luna Blue') unlockAchievement('theme-nostalgist');
                        }}
                        className={`p-2 rounded border flex flex-col items-center gap-1.5 cursor-pointer ${
                          themeVariant === v.id
                            ? 'border-[#0054E3] bg-sky-100 font-bold'
                            : 'border-neutral-400 bg-white hover:bg-neutral-50'
                        }`}
                      >
                        <span className="w-6 h-6 rounded-full border border-black/30" style={{ background: v.dot }} />
                        <span className="text-[11px]">{isFa ? v.fa : v.id}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {ERA_THEME_VARIANTS[era].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setThemeVariant(v)}
                        className={`w-full text-start px-2.5 py-1.5 border cursor-pointer ${
                          themeVariant === v
                            ? 'bg-[#000080] text-white border-[#000080] font-semibold'
                            : 'bg-white border-neutral-400 hover:bg-neutral-100'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'appearance' && (
              <div className="space-y-2">
                <div className="font-semibold">
                  {isXP
                    ? isFa
                      ? 'رنگ پنجره‌ها و دکمه‌های XP:'
                      : 'Windows and buttons color scheme:'
                    : isFa
                      ? 'پالت رنگی کلاسیک ویندوز:'
                      : 'Classic Color Scheme:'}
                </div>
                {isXP ? (
                  <div className="space-y-1">
                    {(['Luna Blue', 'Olive Green', 'Silver'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          setThemeVariant(v);
                          if (v !== 'Luna Blue') unlockAchievement('theme-nostalgist');
                        }}
                        className={`w-full text-start px-2.5 py-1.5 border cursor-pointer ${
                          themeVariant === v
                            ? 'bg-[#316AC5] text-white border-[#0054E3] font-semibold'
                            : 'bg-white border-neutral-400 hover:bg-neutral-100'
                        }`}
                      >
                        {v === 'Luna Blue'
                          ? isFa
                            ? 'پیش‌فرض (آبی لونا)'
                            : 'Default (Luna Blue)'
                          : v === 'Olive Green'
                            ? isFa
                              ? 'سبز زیتونی (Olive Green)'
                              : 'Olive Green'
                            : isFa
                              ? 'نقره‌ای (Silver)'
                              : 'Silver'}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {WIN95_SCHEMES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setWin95Scheme(s.id)}
                        className={`w-full text-start px-2.5 py-1.5 border cursor-pointer ${
                          win95Scheme === s.id
                            ? 'bg-[#000080] text-white border-[#000080] font-semibold'
                            : 'bg-white border-neutral-400 hover:bg-neutral-100'
                        }`}
                      >
                        {isFa ? s.labelFa : s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'screensaver' && (
              <div className="space-y-2.5">
                <div className="font-semibold">{isFa ? 'نوع محافظ صفحه:' : 'Screen saver:'}</div>
                <select
                  value={screensaverMode}
                  onChange={(e) => setScreensaverMode(e.target.value as ScreensaverMode)}
                  className="w-full px-2 py-1.5 bg-white border border-neutral-500 outline-none"
                >
                  <option value="pipes">{isFa ? 'لوله‌های سه‌بعدی (3D Pipes)' : '3D Pipes (OpenGL Classic)'}</option>
                  <option value="starfield">{isFa ? 'میدان ستاره‌ای (Starfield)' : 'Starfield Simulation'}</option>
                  <option value="mystify">{isFa ? 'خطوط هندسی Mystify' : 'Mystify Your Mind'}</option>
                </select>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      openScreensaver();
                    }}
                    className="px-3.5 py-1 border border-neutral-600 bg-white hover:bg-sky-50 font-semibold cursor-pointer"
                  >
                    {isFa ? 'پیش‌نمایش زنده' : 'Preview'}
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-400">
              <button
                type="button"
                onClick={() => downloadWallpaperPng(era, activeWallpaper, themeVariant)}
                className="px-2.5 py-1 bg-white/85 hover:bg-sky-50 border border-neutral-500 font-semibold cursor-pointer text-[11px]"
              >
                {isFa ? 'دانلود والپیپر باکیفیت (HD PNG)' : 'Download Wallpaper (HD PNG)'}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-w-[74px] px-3 py-1 bg-white/85 border border-neutral-500 font-semibold cursor-pointer"
              >
                {isFa ? 'تأیید' : 'OK'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Vista & 7: Aero Glass Personalization Studio
  if (isAero) {
    return (
      <div
        data-testid="era-personalize-dialog"
        dir={isFa ? 'rtl' : 'ltr'}
        className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center p-2"
        style={{ zIndex: Z_LAYERS.flyout + 12 }}
        onPointerDown={() => setOpen(false)}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="w-[560px] max-w-[96vw] rounded-xl border border-white/60 bg-slate-900/86 text-white shadow-[0_24px_64px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl overflow-hidden text-xs select-none"
        >
          <div className="px-4 py-2.5 border-b border-white/20 flex items-center justify-between bg-white/5">
            <span className="font-semibold text-sm">
              {isFa ? 'شخصی‌سازی و رنگ شیشه Aero' : 'Personalization — Window Color and Appearance'}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-6 h-6 rounded bg-red-600/80 hover:bg-red-600 text-white cursor-pointer flex items-center justify-center"
            >
              ×
            </button>
          </div>

          <div className="p-4 space-y-4 max-h-[80vh] overflow-y-auto">
            <div>
              <div className="font-semibold mb-2 text-sky-200">
                {isFa ? 'گالری پس‌زمینه‌های ویندوز:' : 'Desktop Background Gallery:'}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {wallpapers.map((wp) => {
                  const active = activeWallpaper === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => selectWallpaper(wp.id)}
                      className={`p-1 rounded-lg border text-start cursor-pointer transition-all ${
                        active
                          ? 'border-sky-400 bg-sky-500/25 shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                          : 'border-white/15 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div className="h-12 w-full rounded overflow-hidden border border-white/20 mb-1">
                        <EraWallpaperPreview era={era} wallpaperId={wp.id} variant={themeVariant} uid="aero" />
                      </div>
                      <div className="text-[10px] truncate">{isFa ? (wp.labelFa ?? wp.label) : wp.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/15 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-semibold text-sky-200">
                  {isFa ? 'رنگ شیشه پنجره‌ها (Aero Tint):' : 'Window Glass Color:'}
                </span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
                  <input
                    type="checkbox"
                    checked={aeroGlass === 1}
                    onChange={(e) => setAeroGlass(e.target.checked ? 1 : 0)}
                  />
                  <span>{isFa ? 'فعال‌سازی شفافیت Aero Glass' : 'Enable transparency'}</span>
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                {AERO_SWATCHES.map((sw) => (
                  <button
                    key={sw.color}
                    type="button"
                    onClick={() => {
                      setAeroGlassTint(sw.color);
                      unlockAchievement('theme-nostalgist');
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-2 cursor-pointer ${
                      aeroGlassTint === sw.color
                        ? 'border-white bg-white/20 shadow-[0_0_10px_rgba(255,255,255,0.4)]'
                        : 'border-white/20 bg-white/5 hover:bg-white/15'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-sm border border-white/50" style={{ background: sw.color }} />
                    <span>{isFa ? sw.fa : sw.name}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-slate-300 shrink-0">
                  {isFa ? 'غلظت رنگ شیشه:' : 'Color intensity:'}
                </span>
                <input
                  type="range"
                  min={40}
                  max={92}
                  value={Math.round(aeroGlassAlpha * 100)}
                  onChange={(e) => setAeroGlassAlpha(Number(e.target.value) / 100)}
                  className="flex-1 accent-sky-400 cursor-pointer"
                />
                <span className="tabular-nums w-9 text-end">{Math.round(aeroGlassAlpha * 100)}%</span>
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={toggleGadgets}
                className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                  gadgetsVisible
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                    : 'bg-white/10 border-white/25 hover:bg-white/20'
                }`}
              >
                {gadgetsVisible ? (isFa ? 'گجت‌های دسکتاپ فعال' : 'Desktop Gadgets ON') : isFa ? 'نمایش گجت‌های دسکتاپ' : 'Show Desktop Gadgets'}
              </button>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => downloadWallpaperPng(era, activeWallpaper, themeVariant)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-300/40 cursor-pointer"
                >
                  {isFa ? 'دانلود والپیپر HD' : 'Download HD PNG'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    openScreensaver();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-300/40 cursor-pointer"
                >
                  {isFa ? 'محافظ صفحه حباب/لوله‌ها' : 'Preview Screensaver'}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 font-semibold cursor-pointer"
                >
                  {isFa ? 'ذخیره تغییرات' : 'Save changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Windows 8 / 10 / 11: Modern Settings -> Personalization Studio
  const isDarkTheme = era === '10' ? themeVariant !== 'Light' : era === '11' ? themeVariant === 'Dark' : darkMode === 1;

  return (
    <div
      data-testid="era-personalize-dialog"
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-2"
      style={{ zIndex: Z_LAYERS.flyout + 12 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[580px] max-w-[96vw] border shadow-2xl text-xs select-none overflow-hidden ${
          era === '11' ? 'rounded-2xl' : 'rounded-none'
        } ${
          isDarkTheme
            ? 'bg-slate-900/94 text-slate-100 border-white/15'
            : 'bg-white/95 text-slate-900 border-black/15'
        } backdrop-blur-2xl`}
      >
        <div className="px-5 py-3 border-b border-current/10 flex items-center justify-between">
          <span className="font-semibold text-sm">
            {isFa ? 'تنظیمات ← شخصی‌سازی (Personalization)' : 'Settings → Personalization'}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-7 h-7 rounded-lg hover:bg-red-500/20 flex items-center justify-center cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Live Modern Monitor Preview */}
          <div className="flex flex-col sm:flex-row gap-4 items-center p-3 rounded-xl bg-black/10 border border-current/10">
            <div className="relative w-52 h-32 rounded-lg overflow-hidden border-2 border-slate-700 shadow-lg shrink-0">
              <EraWallpaperPreview era={era} wallpaperId={activeWallpaper} variant={themeVariant} uid="mod" />
              <div
                className="absolute bottom-0 inset-x-0 h-5 flex items-center justify-center gap-1.5 backdrop-blur-md border-t border-white/20"
                style={{ background: isDarkTheme ? 'rgba(15,23,42,0.75)' : 'rgba(241,245,249,0.78)' }}
              >
                <span className="w-2.5 h-2.5 rounded-xs" style={{ background: accentColor }} />
                <span className="w-2.5 h-2.5 rounded-xs bg-white/40" />
                <span className="w-2.5 h-2.5 rounded-xs bg-white/40" />
              </div>
            </div>

            <div className="flex-1 space-y-2 w-full">
              <div className="font-semibold">
                {isFa ? 'حالت رنگ سیستم (Theme Mode):' : 'Choose your mode:'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['Light', 'Dark'] as const).map((m) => {
                  const selected = (m === 'Dark') === isDarkTheme;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setDarkMode(m === 'Dark' ? 1 : 0);
                        if (era === '10' || era === '11') setThemeVariant(m);
                        if (era === '11' && (activeWallpaper === 'bloom-light' || activeWallpaper === 'bloom-dark')) {
                          selectWallpaper(m === 'Dark' ? 'bloom-dark' : 'bloom-light');
                        }
                      }}
                      className={`p-2 rounded-lg border text-center font-semibold cursor-pointer ${
                        selected ? 'border-2' : 'border-current/20 opacity-80 hover:opacity-100'
                      }`}
                      style={selected ? { borderColor: accentColor, background: `${accentColor}22` } : undefined}
                    >
                      {m === 'Light' ? (isFa ? 'روشن (Light)' : 'Light') : isFa ? 'تیره (Dark)' : 'Dark'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Wallpaper Thumbnail Gallery */}
          <div>
            <div className="font-semibold mb-2">
              {isFa ? 'انتخاب تصویر پس‌زمینه (Background):' : 'Select a desktop background:'}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {wallpapers.map((wp) => {
                const active = activeWallpaper === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => selectWallpaper(wp.id)}
                    className="p-1 rounded-lg border text-start cursor-pointer transition-all"
                    style={{
                      borderColor: active ? accentColor : 'rgba(128,128,128,0.28)',
                      boxShadow: active ? `0 0 0 2px ${accentColor}55` : undefined,
                    }}
                  >
                    <div className="h-12 w-full rounded overflow-hidden mb-1">
                      <EraWallpaperPreview era={era} wallpaperId={wp.id} variant={themeVariant} uid="mg" />
                    </div>
                    <div className="text-[10px] truncate">{isFa ? (wp.labelFa ?? wp.label) : wp.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Swatches */}
          <div>
            <div className="font-semibold mb-2">{isFa ? 'رنگ تاکیدی ویندوز (Accent color):' : 'Accent color:'}</div>
            <div className="flex flex-wrap gap-2">
              {FLUENT_ACCENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccentColor(c)}
                  className={`w-8 h-8 rounded-lg cursor-pointer border-2 transition-transform ${
                    accentColor === c ? 'scale-110 border-white shadow-lg' : 'border-transparent opacity-85 hover:opacity-100'
                  }`}
                  style={{ background: c }}
                  aria-label={`Accent ${c}`}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-current/10">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadWallpaperPng(era, activeWallpaper, themeVariant)}
                className="px-3.5 py-1.5 rounded-lg border border-current/25 bg-black/10 hover:bg-black/20 font-semibold cursor-pointer"
              >
                {isFa ? 'دانلود والپیپر باکیفیت (HD PNG)' : 'Download Wallpaper (HD PNG)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setMousePropsOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg border border-current/25 bg-black/10 hover:bg-black/20 font-semibold cursor-pointer"
              >
                {isFa ? 'تنظیمات ماوس و رد اشاره‌گر' : 'Mouse Properties'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-5 py-1.5 rounded-lg text-white font-semibold cursor-pointer"
              style={{ background: accentColor }}
            >
              {isFa ? 'بستن' : 'Done'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
