/**
 * Phase 5E-2: Iconic `Vista / Win 7` `Windows Media Center` (`ehshell.exe`)
 * - 10-foot glossy royal-blue interface with silk-wave animated backdrop
 * - Full Arrow-Key (`ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight`/`Enter`/`Escape`)
 *   AND Mouse/Touch navigation with soft `mce-nav` Web Audio chimes!
 * - Wired 100% live to `Shared VFS`:
 *   1. `Pictures + Videos`: Ken Burns Animated Slideshow of `C:\Pictures`
 *      (including Paint & Snipping Tool captures!) + native `<video controls>` playback
 *      of `.webm`/`.mp4` in `C:\Videos` (including Movie Maker exports!)
 *   2. `Music`: Jukebox playing `C:\Music` & built-in `MUSEUM_SYNTH_TRACKS`
 *   3. `Museum TV Guide`: Interactive 5-channel historical broadcast launcher!
 * - Zero Unicode emojis.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppSpecificIcon } from '../components/AppSpecificIcons';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { VFS_IDS, useVFS } from '../kernel/vfs';
import { Z_LAYERS } from '../kernel/zLayers';
import { playArcadeSfx } from '../system/arcadeScoresStore';
import {
  MUSEUM_SYNTH_TRACKS,
  getMuseumTrackUrl,
  resolveVfsMediaSource,
} from '../system/mediaDspEngine';
import { useSystemSettings } from '../system/systemSettingsStore';
import { VFS_MUSIC_ID, VFS_VIDEOS_ID, isImageNode } from '../system/vfsStore';
import { openEraGuidedTour } from './EraGuidedTourApp';

export const MEDIA_CENTER_OPEN_EVENT = 'wes:open-media-center';

export function openMediaCenter(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MEDIA_CENTER_OPEN_EVENT));
}

type HubSection = 'menu' | 'pictures' | 'videos' | 'music' | 'tv';

const TV_CHANNELS: Array<{ ch: string; era: EraId; titleEn: string; titleFa: string; descEn: string; descFa: string }> = [
  { ch: '01', era: '1.0', titleEn: '1985 CRT Dawn', titleFa: 'طلوع ۱۹۸۵', descEn: 'Tiled MS-DOS windows & Reversi 1985', descFa: 'پنجره‌های کاشی‌چین و رورسی ۱۹۸۵' },
  { ch: '02', era: '95', titleEn: '1995 Launch Party', titleFa: 'جشن عرضه ۹۵', descEn: 'Cascading Start Menu & Space Pinball', descFa: 'منوی Start آبشاری و پینبال فضایی' },
  { ch: '03', era: 'xp', titleEn: '2001 XP Bliss Tour', titleFa: 'تور بلیس XP', descEn: 'Multimedia Tour Windows XP & Luna UI', descFa: 'تور چندرسانه‌ای XP و رابط لونا' },
  { ch: '04', era: 'vista', titleEn: '2007 Vista Aero Lab', titleFa: 'ویستا آئرو ۲۰۰۷', descEn: 'DreamScene living wallpaper & Purble Place', descFa: 'DreamScene زنده و Purble Place' },
  { ch: '05', era: '11', titleEn: '2026 Fluent Future', titleFa: 'آینده فلوئنت ۱۱', descEn: 'Mica glass, Snap Layouts & Alt+V Clipboard', descFa: 'شیشه Mica، Snap و کلیپ‌بورد Alt+V' },
];

export const MediaCenterApp: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const nodes = useVFS((s) => s.nodes);
  const { settings } = useSystemSettings();

  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<HubSection>('menu');
  const [menuIdx, setMenuIdx] = useState(0);
  const [picIdx, setPicIdx] = useState(0);
  const [playingSlideshow, setPlayingSlideshow] = useState(true);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeTrackUrl, setActiveTrackUrl] = useState<string | null>(null);
  const [activeTrackTitle, setActiveTrackTitle] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const pictures = useMemo(
    () =>
      Object.values(nodes).filter(
        (n) => n.kind === 'file' && n.parentId === VFS_IDS.pictures && isImageNode(n),
      ),
    [nodes],
  );
  const videos = useMemo(
    () =>
      Object.values(nodes).filter(
        (n) =>
          n.kind === 'file' &&
          n.parentId === VFS_VIDEOS_ID &&
          /\.(webm|mp4|mov|ogg)$/i.test(n.name),
      ),
    [nodes],
  );
  const musicTracks = useMemo(() => {
    const vfsMusic = Object.values(nodes)
      .filter((n) => n.kind === 'file' && n.parentId === VFS_MUSIC_ID)
      .map((n) => {
        const res = resolveVfsMediaSource(n.content);
        return res.url ? { id: n.id, title: n.name, url: res.url } : null;
      })
      .filter((x): x is { id: string; title: string; url: string } => Boolean(x));
    const synth = MUSEUM_SYNTH_TRACKS.map((t) => ({
      id: t.id,
      title: `${t.title} (${t.artist})`,
      url: getMuseumTrackUrl(t.id),
    }));
    return [...vfsMusic, ...synth];
  }, [nodes]);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setSection('menu');
    };
    window.addEventListener(MEDIA_CENTER_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(MEDIA_CENTER_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) {
      setActiveTrackUrl(null);
      setActiveVideoUrl(null);
      if (audioRef.current) audioRef.current.pause();
    }
  }, [open]);

  // Ken Burns slideshow auto-advance
  useEffect(() => {
    if (!open || section !== 'pictures' || !playingSlideshow || pictures.length < 2) return;
    const id = window.setInterval(() => {
      setPicIdx((i) => (i + 1) % pictures.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [open, section, playingSlideshow, pictures.length]);

  // Sync audio element volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, (settings.volMaster / 100) * (settings.volMedia / 100)));
    }
  }, [settings.volMaster, settings.volMedia, activeTrackUrl]);

  const menuCards: Array<{ id: HubSection; titleEn: string; titleFa: string; subEn: string; subFa: string }> = [
    { id: 'pictures', titleEn: 'Pictures', titleFa: 'تصاویر', subEn: `${pictures.length} VFS photos · Ken Burns`, subFa: `${pictures.length} عکس در C:\\Pictures` },
    { id: 'videos', titleEn: 'Videos', titleFa: 'ویدیوها', subEn: `${videos.length} .WEBM/.MP4 clips`, subFa: `${videos.length} ویدیو در C:\\Videos` },
    { id: 'music', titleEn: 'Music', titleFa: 'موسیقی', subEn: `${musicTracks.length} playable tracks`, subFa: `${musicTracks.length} قطعه صوتی` },
    { id: 'tv', titleEn: 'Museum TV', titleFa: 'راهنمای تلویزیون', subEn: '5 interactive era channels', subFa: '۵ کانال تعاملی تاریخ ویندوز' },
  ];

  // Full Arrow-Key / Enter / Esc 10-foot navigation
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (section !== 'menu') {
          setSection('menu');
          playArcadeSfx('mce-nav');
        } else {
          setOpen(false);
        }
        return;
      }
      if (section === 'menu') {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          setMenuIdx((i) => (i + 1) % menuCards.length);
          playArcadeSfx('mce-nav');
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          setMenuIdx((i) => (i - 1 + menuCards.length) % menuCards.length);
          playArcadeSfx('mce-nav');
        } else if (e.key === 'Enter') {
          e.preventDefault();
          setSection(menuCards[menuIdx].id);
          playArcadeSfx('mce-nav');
        }
      } else if (section === 'pictures' && pictures.length > 0) {
        if (e.key === 'ArrowRight') {
          setPicIdx((i) => (i + 1) % pictures.length);
          playArcadeSfx('mce-nav');
        } else if (e.key === 'ArrowLeft') {
          setPicIdx((i) => (i - 1 + pictures.length) % pictures.length);
          playArcadeSfx('mce-nav');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, section, menuIdx, menuCards, pictures.length]);

  if (!open) return null;

  const activePic = pictures[picIdx % Math.max(1, pictures.length)];

  return (
    <div
      data-testid="media-center-app"
      className="fixed inset-0 flex items-center justify-center p-2 sm:p-4 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 39 }}
    >
      <style>{`
        @keyframes mce-kb { 0% { transform: scale(1.0) translate(0, 0); } 100% { transform: scale(1.12) translate(-1.5%, -1%); } }
        .mce-ken-burns { animation: mce-kb 5s ease-in-out infinite alternate; }
        @media (prefers-reduced-motion: reduce) { .mce-ken-burns { animation: none; } }
      `}</style>

      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className="pointer-events-auto relative flex flex-col w-[820px] max-w-[97vw] h-[540px] max-h-[90dvh] rounded-xl overflow-hidden border-2 border-sky-400/75 shadow-[0_24px_65px_rgba(0,0,0,0.75)] text-white select-none"
        style={{
          background: 'radial-gradient(ellipse at 25% 20%, #1D4ED8 0%, #0C2E8A 48%, #04133D 100%)',
        }}
      >
        {/* Flowing Blue Silk Wave Backdrop */}
        <svg viewBox="0 0 820 540" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none opacity-35" aria-hidden="true">
          <path d="M0 320 C240 210, 520 430, 820 260 L820 540 L0 540 Z" fill="#38BDF8" />
          <path d="M0 390 C280 280, 560 490, 820 350 L820 540 L0 540 Z" fill="#1E40AF" />
        </svg>

        {/* Top Chrome */}
        <div className="relative z-10 px-5 py-3 flex items-center justify-between border-b border-white/15 shrink-0">
          <div className="flex items-center gap-3">
            <AppSpecificIcon id="mediacenter" size={26} era="vista" />
            <div>
              <div className="text-base font-light tracking-wide">Windows Media Center</div>
              <div className="text-[10px] text-sky-200">
                {isFa ? 'کنترل با کلیدهای جهت‌نما و Enter / Esc' : 'Arrow keys + Enter / Esc · Live Shared VFS'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {section !== 'menu' && (
              <button
                type="button"
                onClick={() => {
                  setSection('menu');
                  playArcadeSfx('mce-nav');
                }}
                className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
              >
                {isFa ? 'خانه' : 'Home'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-7 h-7 rounded-full bg-white/15 hover:bg-red-600 flex items-center justify-center font-bold cursor-pointer"
            >
              x
            </button>
          </div>
        </div>

        {/* Main 10-Foot Stage */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto p-6 flex flex-col">
          {section === 'menu' && (
            <div className="my-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
              {menuCards.map((card, i) => {
                const active = menuIdx === i;
                return (
                  <button
                    key={card.id}
                    type="button"
                    data-testid={`mce-tile-${card.id}`}
                    onMouseEnter={() => setMenuIdx(i)}
                    onClick={() => {
                      setSection(card.id);
                      playArcadeSfx('mce-nav');
                    }}
                    className={`p-6 rounded-2xl text-start border-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#0EA5E9]/85 to-[#2563EB]/85 border-white shadow-[0_0_28px_rgba(56,189,248,0.55)] scale-[1.02]'
                        : 'bg-white/10 border-white/20 hover:bg-white/18'
                    }`}
                  >
                    <div className="text-2xl font-light tracking-tight">{isFa ? card.titleFa : card.titleEn}</div>
                    <div className="text-xs text-sky-100 mt-1">{isFa ? card.subFa : card.subEn}</div>
                  </button>
                );
              })}
            </div>
          )}

          {section === 'pictures' && (
            <div className="flex-1 min-h-0 flex flex-col gap-3">
              <div className="flex-1 min-h-0 rounded-xl bg-black/50 border border-white/25 overflow-hidden relative flex items-center justify-center">
                {activePic && typeof activePic.content === 'string' && activePic.content.startsWith('data:image/') ? (
                  <img
                    src={activePic.content}
                    alt={activePic.name}
                    className={`w-full h-full object-contain ${playingSlideshow ? 'mce-ken-burns' : ''}`}
                  />
                ) : (
                  <div className="text-center space-y-2 p-6 text-sky-100">
                    <div className="text-lg font-light">
                      {isFa ? 'تصویری در C:\\Pictures یافت نشد' : 'No images in C:\\Pictures yet'}
                    </div>
                    <div className="text-xs opacity-80">
                      {isFa ? 'با Paint یا Snipping Tool تصویری ذخیره کنید تا اینجا نمایش داده شود.' : 'Save artwork from MS Paint or a Snipping Tool capture to launch your slideshow!'}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="truncate font-semibold">{activePic?.name ?? 'Empty'}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => setPicIdx((i) => (i - 1 + Math.max(1, pictures.length)) % Math.max(1, pictures.length))} className="px-3 py-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer">
                    Prev
                  </button>
                  <button type="button" onClick={() => setPlayingSlideshow((v) => !v)} className="px-3 py-1 rounded bg-sky-500 hover:bg-sky-400 font-bold cursor-pointer">
                    {playingSlideshow ? 'Pause' : 'Play'}
                  </button>
                  <button type="button" onClick={() => setPicIdx((i) => (i + 1) % Math.max(1, pictures.length))} className="px-3 py-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer">
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'videos' && (
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 flex-1 min-h-0">
              <div className="space-y-1.5 overflow-y-auto">
                {videos.length === 0 ? (
                  <div className="p-3 rounded-xl bg-white/10 text-xs text-sky-100">
                    {isFa
                      ? 'ویدیویی در C:\\Videos نیست. در Movie Maker XP یک ویدیوی .WEBM بسازید!'
                      : 'No videos in C:\\Videos yet. Export a .WEBM clip from XP Movie Maker 2.1!'}
                  </div>
                ) : (
                  videos.map((v) => {
                    const src = resolveVfsMediaSource(v.content).url;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setActiveVideoUrl(src || null)}
                        className="w-full text-start px-3 py-2 rounded-lg bg-white/10 hover:bg-sky-500/70 cursor-pointer truncate text-xs"
                      >
                        {v.name}
                      </button>
                    );
                  })
                )}
              </div>
              <div className="rounded-xl bg-black/60 border border-white/20 flex items-center justify-center overflow-hidden p-2">
                {activeVideoUrl ? (
                  <video src={activeVideoUrl} controls autoPlay className="max-w-full max-h-full rounded" />
                ) : (
                  <span className="text-sky-200 text-xs">
                    {isFa ? 'یک ویدیو را برای پخش انتخاب کنید' : 'Select a video clip from C:\\Videos to play'}
                  </span>
                )}
              </div>
            </div>
          )}

          {section === 'music' && (
            <div className="flex-1 min-h-0 flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto">
                {musicTracks.map((tr) => {
                  const active = activeTrackUrl === tr.url;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => {
                        setActiveTrackUrl(tr.url);
                        setActiveTrackTitle(tr.title);
                      }}
                      className={`p-3 rounded-xl border text-start cursor-pointer transition-all ${
                        active ? 'bg-sky-500/60 border-white shadow-lg' : 'bg-white/10 border-white/15 hover:bg-white/20'
                      }`}
                    >
                      <div className="text-xs font-bold truncate">{tr.title}</div>
                      <div className="text-[10px] text-sky-200 mt-0.5">{active ? 'Now Playing' : 'Click to Play'}</div>
                    </button>
                  );
                })}
              </div>
              {activeTrackUrl && (
                <div className="shrink-0 p-3 rounded-xl bg-black/45 border border-white/20 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold truncate">{activeTrackTitle}</span>
                  <audio ref={audioRef} src={activeTrackUrl} controls autoPlay className="h-8 max-w-full" />
                </div>
              )}
            </div>
          )}

          {section === 'tv' && (
            <div className="space-y-2.5 overflow-y-auto">
              {TV_CHANNELS.map((ch) => (
                <button
                  key={ch.ch}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    useSystem.getState().switchEra(ch.era);
                    if (ch.era === 'xp') window.setTimeout(() => openEraGuidedTour(), 180);
                  }}
                  className="w-full p-3.5 rounded-xl bg-white/10 hover:bg-sky-500/65 border border-white/20 flex items-center justify-between gap-3 text-start cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-xl font-black text-sky-300 font-mono shrink-0">CH {ch.ch}</span>
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate">{isFa ? ch.titleFa : ch.titleEn}</div>
                      <div className="text-[11px] text-sky-100/85 truncate">{isFa ? ch.descFa : ch.descEn}</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/15 shrink-0">
                    {isFa ? 'تماشا' : 'Tune In'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
