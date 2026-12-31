import React, { useEffect, useState } from 'react';
import { ERA_THEME_VARIANTS } from '../eras';
import { ERA_WALLPAPERS } from '../eras/wallpapers';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore, Win95Scheme } from './realismStore';

const AERO_SWATCHES = [
  { name: 'Sky', color: '#1E88E5' },
  { name: 'Twilight', color: '#4F46E5' },
  { name: 'Frost', color: '#94A3B8' },
  { name: 'Leaf', color: '#10B981' },
  { name: 'Ruby', color: '#E11D48' },
  { name: 'Sun', color: '#F59E0B' },
];

const FLUENT_ACCENTS = ['#0078D4', '#0099BC', '#7A7574', '#8764B8', '#E74856', '#10893E', '#F7630C', '#FFB900'];

const WIN95_SCHEMES: { id: Win95Scheme; label: string; desktop: string; title: string; bar: string }[] = [
  { id: 'standard', label: 'Windows Standard', desktop: '#008080', title: '#000080', bar: '#C0C0C0' },
  { id: 'rainy', label: 'Rainy Day', desktop: '#334155', title: '#336699', bar: '#CBD5E1' },
  { id: 'high-contrast', label: 'High Contrast Black', desktop: '#000000', title: '#800080', bar: '#1F2937' },
];

export const EraPersonalizeDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const open = useRealismStore((s) => s.personalizeOpen);
  const setOpen = useRealismStore((s) => s.setPersonalizeOpen);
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
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [activeWallpaper, setActiveWallpaper] = useEraSetting(era, 'ActiveWallpaper', 'default');
  const [, setCustomWallpaper] = useSimSetting<string>('CustomWallpaper', '');
  const [themeVariant, setThemeVariant] = useEraSetting(era, 'ThemeVariant', ERA_THEME_VARIANTS[era][0] ?? 'Default');
  const [darkMode, setDarkMode] = useSimSetting<number>('DarkMode', 0);

  const [tab, setTab] = useState<'themes' | 'desktop' | 'screensaver' | 'appearance'>('themes');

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

  const previewSky =
    activeWallpaper === 'clouds'
      ? 'linear-gradient(180deg, #1D63B8, #BBE0FA)'
      : activeWallpaper === 'circuit'
        ? '#0B3B2E'
        : activeWallpaper === 'azul'
          ? 'linear-gradient(180deg, #034EA2, #0E6B6E)'
          : activeWallpaper === 'autumn'
            ? 'linear-gradient(165deg, #7C2D12, #D97706)'
            : era === 'xp'
              ? 'linear-gradient(180deg, #3B82F6 0%, #93C5FD 55%, #4EA32A 56%, #286A14 100%)'
              : WIN95_SCHEMES.find((s) => s.id === win95Scheme)?.desktop ?? '#008080';

  const previewTitle =
    era === 'xp'
      ? themeVariant === 'Olive Green'
        ? '#6E8446'
        : themeVariant === 'Silver'
          ? '#9CA3AF'
          : '#0054E3'
      : WIN95_SCHEMES.find((s) => s.id === win95Scheme)?.title ?? '#000080';

  if (isClassic || isXP) {
    return (
      <div
        data-testid="era-personalize-dialog"
        className="fixed inset-0 bg-black/35 flex items-center justify-center"
        style={{ zIndex: Z_LAYERS.flyout + 12 }}
        onPointerDown={() => setOpen(false)}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`w-[430px] max-w-[95vw] text-xs select-none ${
            isXP
              ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
              : 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
          }`}
        >
          <div
            className="flex items-center justify-between px-3 py-1.5 font-semibold text-white"
            style={{
              background: isXP
                ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                : previewTitle,
            }}
          >
            <span>Display Properties</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-5 h-5 flex items-center justify-center bg-red-600/80 hover:bg-red-600 text-white cursor-pointer rounded-xs"
            >
              ×
            </button>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Tabs */}
            <div className="flex border-b border-neutral-400 gap-1">
              {(
                [
                  ['themes', 'Themes'],
                  ['desktop', 'Desktop'],
                  ['screensaver', 'Screen Saver'],
                  ['appearance', 'Appearance'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`px-2.5 py-1 rounded-t border border-b-0 cursor-pointer ${
                    tab === id
                      ? 'bg-white/80 border-neutral-500 font-semibold -mb-px pb-1.5'
                      : 'bg-black/5 border-neutral-400 text-neutral-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Live Miniature CRT/LCD Monitor Preview SVG */}
            <div className="flex justify-center py-1">
              <div className="relative w-44 h-32 rounded-lg bg-[#D6D3CE] border-2 border-[#808080] p-2 shadow-inner flex flex-col items-center">
                <div
                  className="w-full h-22 border-2 border-black relative overflow-hidden p-1.5"
                  style={{ background: previewSky }}
                >
                  <div className="w-24 h-12 bg-white border border-black/40 shadow">
                    <div className="h-3 px-1 text-[7px] text-white font-bold flex items-center" style={{ background: previewTitle }}>
                      Active Window
                    </div>
                    <div className="p-1 text-[7px] text-neutral-700">
                      {tab === 'screensaver' ? `Mode: ${screensaverMode}` : 'Window Text'}
                    </div>
                  </div>
                </div>
                <div className="w-10 h-2 bg-[#808080] mt-1 rounded-b" />
              </div>
            </div>

            {/* Tab Panels */}
            {tab === 'themes' && (
              <div className="space-y-2">
                <div className="font-semibold">Theme / Variant:</div>
                <div className="flex flex-wrap gap-1.5">
                  {ERA_THEME_VARIANTS[era].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setThemeVariant(v)}
                      className={`px-2.5 py-1 border cursor-pointer ${
                        themeVariant === v
                          ? 'bg-[#000080] text-white border-black font-semibold'
                          : 'bg-white border-neutral-400 hover:bg-sky-50'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'desktop' && (
              <div className="space-y-2">
                <div className="font-semibold">Background Wallpaper:</div>
                <div className="border border-neutral-500 bg-white max-h-28 overflow-y-auto">
                  {wallpapers.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => selectWallpaper(w.id)}
                      className={`w-full text-left px-2.5 py-1 cursor-pointer ${
                        activeWallpaper === w.id ? 'bg-[#316AC5] text-white font-semibold' : 'hover:bg-sky-50'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'screensaver' && (
              <div className="space-y-2.5">
                <div className="font-semibold">Screen Saver Mode:</div>
                <div className="flex items-center gap-2">
                  <select
                    value={screensaverMode}
                    onChange={(e) => setScreensaverMode(e.target.value as 'pipes' | 'starfield' | 'mystify')}
                    className="flex-1 px-2 py-1 bg-white border border-neutral-500"
                  >
                    <option value="pipes">{isXP ? 'Bouncing Windows XP Logo' : '3D Pipes (+ Teapot)'}</option>
                    <option value="starfield">{isXP ? 'Bouncing Windows XP Logo' : '3D Starfield Simulation'}</option>
                    <option value="mystify">{isXP ? 'Bouncing Windows XP Logo' : 'Mystify Your Mind'}</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      openScreensaver();
                    }}
                    className="px-3 py-1 bg-[#E1E1E1] border border-neutral-600 cursor-pointer font-semibold"
                  >
                    Preview
                  </button>
                </div>
                <div className="text-[11px] text-neutral-600">Wait time: 1 minute of inactivity</div>
              </div>
            )}

            {tab === 'appearance' && (
              <div className="space-y-2">
                <div className="font-semibold">
                  {isXP ? 'XP Luna Color Scheme:' : 'Windows Color Scheme:'}
                </div>
                {isXP ? (
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['Luna Blue', 'Olive Green', 'Silver'] as const).map((scheme) => (
                      <button
                        key={scheme}
                        type="button"
                        onClick={() => {
                          setThemeVariant(scheme);
                          if (scheme !== 'Luna Blue') unlockAchievement('theme-nostalgist');
                        }}
                        className={`px-2 py-1.5 border cursor-pointer font-medium ${
                          themeVariant === scheme
                            ? 'bg-[#316AC5] text-white border-[#003399]'
                            : 'bg-white border-neutral-400 hover:bg-sky-50'
                        }`}
                      >
                        {scheme}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    {WIN95_SCHEMES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setWin95Scheme(s.id)}
                        className={`px-2 py-1.5 border cursor-pointer text-[11px] ${
                          win95Scheme === s.id
                            ? 'bg-[#000080] text-white border-black font-semibold'
                            : 'bg-white border-neutral-400'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-black/15">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-w-[76px] px-3 py-1 bg-[#E1E1E1] border border-neutral-600 font-semibold cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isAero) {
    return (
      <div
        data-testid="era-personalize-dialog"
        className="fixed inset-0 bg-black/35 flex items-center justify-center"
        style={{ zIndex: Z_LAYERS.flyout + 12 }}
        onPointerDown={() => setOpen(false)}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="w-[460px] max-w-[95vw] rounded-lg border border-white/70 bg-slate-100/90 text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-xl overflow-hidden text-xs select-none"
        >
          <div
            className="flex items-center justify-between px-4 py-2 font-semibold text-white"
            style={{ background: aeroGlassTint }}
          >
            <span>Window Color and Appearance</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-6 h-5 rounded bg-red-600/80 hover:bg-red-600 text-white cursor-pointer"
            >
              ×
            </button>
          </div>

          <div className="p-4 space-y-4">
            <div>
              <div className="font-semibold mb-2">Aero Glass Tint Color</div>
              <div className="grid grid-cols-6 gap-2">
                {AERO_SWATCHES.map((sw) => (
                  <button
                    key={sw.name}
                    type="button"
                    onClick={() => {
                      setAeroGlassTint(sw.color);
                      unlockAchievement('theme-nostalgist');
                    }}
                    className={`flex flex-col items-center gap-1 p-1.5 rounded border cursor-pointer ${
                      aeroGlassTint === sw.color ? 'border-slate-900 bg-sky-100' : 'border-slate-300 bg-white/70'
                    }`}
                  >
                    <span className="w-7 h-7 rounded shadow-inner border border-white" style={{ background: sw.color }} />
                    <span className="text-[10px]">{sw.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Glass Color Intensity</span>
                <span>{Math.round(aeroGlassAlpha * 100)}%</span>
              </div>
              <input
                type="range"
                min={45}
                max={92}
                value={Math.round(aeroGlassAlpha * 100)}
                onChange={(e) => setAeroGlassAlpha(Number(e.target.value) / 100)}
                className="w-full cursor-pointer accent-sky-600"
              />
            </div>

            <div>
              <div className="font-semibold mb-1.5">Desktop Background</div>
              <div className="grid grid-cols-3 gap-1.5">
                {wallpapers.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => selectWallpaper(w.id)}
                    className={`px-2 py-1.5 rounded border text-left truncate cursor-pointer ${
                      activeWallpaper === w.id
                        ? 'bg-sky-600 text-white border-sky-700 font-semibold'
                        : 'bg-white border-slate-300 hover:bg-sky-50'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-300">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openScreensaver();
                }}
                className="px-3 py-1.5 rounded border border-slate-400 bg-white hover:bg-sky-50 cursor-pointer"
              >
                Preview Bubbles Screensaver
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 rounded border border-sky-700 bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Windows 8 / 10 / 11 Fluent Personalization
  return (
    <div
      data-testid="era-personalize-dialog"
      className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center"
      style={{ zIndex: Z_LAYERS.flyout + 12 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[480px] max-w-[95vw] overflow-hidden text-xs select-none shadow-2xl border ${
          darkMode === 1
            ? 'bg-slate-900/95 text-slate-100 border-white/15'
            : 'bg-white/95 text-slate-900 border-black/15'
        } ${era === '11' ? 'rounded-2xl' : 'rounded-sm'}`}
      >
        <div className="px-5 py-3.5 border-b border-current/10 flex items-center justify-between">
          <span className="text-sm font-semibold">Settings → Personalization</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-7 h-7 rounded-md hover:bg-current/10 cursor-pointer flex items-center justify-center"
          >
            ×
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex items-center justify-between p-3 rounded-xl border border-current/10 bg-current/[0.04]">
            <div>
              <div className="font-semibold">Choose your mode</div>
              <div className="text-[11px] opacity-65">Switch between Light and Dark shell surfaces</div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setDarkMode(0)}
                className={`px-3 py-1 rounded-md border cursor-pointer ${
                  darkMode === 0 ? 'text-white border-transparent font-semibold' : 'border-current/20'
                }`}
                style={darkMode === 0 ? { background: accentColor } : undefined}
              >
                Light
              </button>
              <button
                type="button"
                onClick={() => setDarkMode(1)}
                className={`px-3 py-1 rounded-md border cursor-pointer ${
                  darkMode === 1 ? 'text-white border-transparent font-semibold' : 'border-current/20'
                }`}
                style={darkMode === 1 ? { background: accentColor } : undefined}
              >
                Dark
              </button>
            </div>
          </div>

          <div>
            <div className="font-semibold mb-2">Accent Color</div>
            <div className="flex flex-wrap gap-2">
              {FLUENT_ACCENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccentColor(c)}
                  className={`w-8 h-8 rounded-lg cursor-pointer border-2 transition-transform ${
                    accentColor === c ? 'scale-110 border-white shadow-md' : 'border-transparent'
                  }`}
                  style={{ background: c }}
                  aria-label={`Accent ${c}`}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="font-semibold mb-2">Background Gallery</div>
            <div className="grid grid-cols-3 gap-2">
              {wallpapers.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => selectWallpaper(w.id)}
                  className={`p-2 rounded-lg border text-left truncate cursor-pointer ${
                    activeWallpaper === w.id
                      ? 'text-white border-transparent font-semibold'
                      : 'border-current/15 hover:bg-current/5'
                  }`}
                  style={activeWallpaper === w.id ? { background: accentColor } : undefined}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-1.5 rounded-lg text-white font-semibold cursor-pointer"
              style={{ background: accentColor }}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
