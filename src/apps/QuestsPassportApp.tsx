/**
 * Phase 5D-3: `Time-Traveler Quests & Museum Passport` Window
 * - Displays live SVG progress ring (`completed / 16`)
 * - 4 tier filter tabs (`Time Explorer`, `System Engineer`, `Digital Creator`, `Retro Champion`)
 * - 16 quests wired to live OS events with 1-click "Jump to Mission" launchers
 * - Unlocked Rewards gallery allowing 1-click activation of 3 bespoke SVG Collector Wallpapers
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import {
  COLLECTOR_WALLPAPERS,
  QUEST_DEFINITIONS,
  QUEST_TIERS,
  type QuestTierId,
  resetAllQuests,
  setActiveCollectorWallpaperId,
  useQuestsStore,
} from '../system/questsStore';
import { resetCustomWallpaper, setCustomWallpaperDataUrl } from '../system/vfsStore';

export const QUESTS_OPEN_EVENT = 'wes:open-quests';

export function openQuestsPassport(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(QUESTS_OPEN_EVENT));
}

const QuestBadgeSvg: React.FC<{ done: boolean; color: string }> = ({ done, color }) => (
  <svg width="26" height="26" viewBox="0 0 28 28" className="shrink-0" aria-hidden="true">
    <circle
      cx="14"
      cy="14"
      r="12"
      fill={done ? color : 'rgba(148,163,184,0.16)'}
      stroke={done ? color : 'rgba(148,163,184,0.5)'}
      strokeWidth="1.5"
    />
    {done ? (
      <path d="M8.5 14.5l3.6 3.5 7.4-7.8" fill="none" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <circle cx="14" cy="14" r="3.2" fill="rgba(148,163,184,0.55)" />
    )}
  </svg>
);

export const QuestsPassportSurface: React.FC<{
  compact?: boolean;
  onJumpAction?: (launchKey: string) => void;
}> = ({ compact = false, onJumpAction }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const snap = useQuestsStore();

  const [tab, setTab] = useState<'all' | QuestTierId | 'rewards'>('all');

  const completedCount = Object.keys(snap.completed).length;
  const totalCount = QUEST_DEFINITIONS.length;
  const pct = Math.round((completedCount / totalCount) * 100);
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  const filteredQuests = useMemo(() => {
    if (tab === 'all') return QUEST_DEFINITIONS;
    if (tab === 'rewards') return [];
    return QUEST_DEFINITIONS.filter((q) => q.tier === tab);
  }, [tab]);

  const isDark = compact || ((era === '10' || era === '11') && darkMode === 1);

  return (
    <div
      data-testid="quests-passport-surface"
      dir={isFa ? 'rtl' : 'ltr'}
      className={`flex-1 min-h-0 flex flex-col text-xs overflow-hidden ${
        isDark ? 'bg-[#0F172A] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      {/* Header Progress Card */}
      <div
        className={`shrink-0 p-3 border-b flex items-center justify-between gap-3 ${
          isDark ? 'bg-[#0B1222] border-white/12' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <svg width="58" height="58" viewBox="0 0 60 60" className="shrink-0" aria-hidden="true">
            <circle cx="30" cy="30" r={radius} fill="none" stroke="rgba(148,163,184,0.28)" strokeWidth="5.5" />
            <circle
              cx="30"
              cy="30"
              r={radius}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 30 30)"
            />
            <text
              x="30"
              y="34"
              textAnchor="middle"
              fontSize="12"
              fontWeight="800"
              fill={isDark ? '#F8FAFC' : '#0F172A'}
            >
              {pct}%
            </text>
          </svg>
          <div className="min-w-0">
            <div className="font-bold text-sm truncate">
              {isFa ? 'گذرنامه سفر در زمان' : 'Time-Traveler Passport'}
            </div>
            <div className="text-[11px] opacity-75">
              {isFa
                ? `${completedCount} از ${totalCount} ماموریت تکمیل‌شده`
                : `${completedCount} / ${totalCount} Quests Complete`}
            </div>
            <div className="text-[10px] text-sky-500 font-semibold mt-0.5">
              {isFa
                ? `${snap.visitedEras.length} نسل بازدید شده`
                : `${snap.visitedEras.length} era(s) explored`}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setTab('rewards')}
          className={`shrink-0 px-3 py-1.5 rounded-lg font-bold text-[11px] cursor-pointer ${
            tab === 'rewards'
              ? 'bg-amber-400 text-slate-950'
              : isDark
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                : 'bg-amber-100 text-amber-800 border border-amber-300'
          }`}
        >
          {isFa ? 'جوایز' : 'Rewards'}
        </button>
      </div>

      {/* Tier Filter Tabs */}
      <div
        className={`shrink-0 px-2 py-1.5 border-b flex gap-1 overflow-x-auto ${
          isDark ? 'bg-[#090F1D] border-white/10' : 'bg-slate-100 border-slate-200'
        }`}
      >
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`shrink-0 px-2.5 ${compact ? 'min-h-[38px]' : 'py-1'} rounded-md text-[11px] font-semibold cursor-pointer ${
            tab === 'all' ? 'bg-sky-500 text-white' : isDark ? 'bg-white/8 text-slate-200' : 'bg-white text-slate-700'
          }`}
        >
          {isFa ? 'همه (۱۶)' : 'All (16)'}
        </button>
        {QUEST_TIERS.map((tier) => (
          <button
            key={tier.id}
            type="button"
            onClick={() => setTab(tier.id)}
            className={`shrink-0 px-2.5 ${compact ? 'min-h-[38px]' : 'py-1'} rounded-md text-[11px] font-semibold cursor-pointer ${
              tab === tier.id ? 'bg-sky-500 text-white' : isDark ? 'bg-white/8 text-slate-200' : 'bg-white text-slate-700'
            }`}
          >
            {isFa ? tier.labelFa : tier.labelEn}
          </button>
        ))}
      </div>

      {/* Body: Quests List OR Rewards Wallpapers */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
        {tab === 'rewards' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-xs">
                {isFa ? 'تصاویر زمینه کلکسیونی قابل آزادسازی' : 'Unlockable Collector Wallpapers'}
              </div>
              <button
                type="button"
                onClick={() => {
                  resetCustomWallpaper();
                  setActiveCollectorWallpaperId(null);
                }}
                className="px-2.5 py-1 rounded border border-current/25 text-[10.5px] cursor-pointer"
              >
                {isFa ? 'بازگشت به پیش‌فرض نسل' : 'Reset to Era Default'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {COLLECTOR_WALLPAPERS.map((wp) => {
                const unlocked = completedCount >= wp.requiredQuests;
                const active = snap.activeCollectorWallpaper === wp.id;
                return (
                  <div
                    key={wp.id}
                    className={`rounded-xl border overflow-hidden flex flex-col ${
                      isDark ? 'bg-white/5 border-white/15' : 'bg-white border-slate-300'
                    }`}
                  >
                    <div className="h-24 relative bg-slate-900">
                      <img
                        src={wp.svgDataUrl}
                        alt={wp.titleEn}
                        className={`w-full h-full object-cover ${unlocked ? '' : 'opacity-35 grayscale'}`}
                      />
                      {!unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-white font-bold text-[10.5px]">
                          {isFa ? `نیاز به ${wp.requiredQuests} ماموریت` : `Unlock at ${wp.requiredQuests} quests`}
                        </div>
                      )}
                    </div>
                    <div className="p-2.5 space-y-2">
                      <div className="font-bold text-[11.5px] truncate">
                        {isFa ? wp.titleFa : wp.titleEn}
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          setCustomWallpaperDataUrl(wp.svgDataUrl);
                          setActiveCollectorWallpaperId(wp.id);
                        }}
                        className={`w-full py-1.5 rounded-lg text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          active ? 'bg-emerald-500 text-white' : 'bg-sky-600 text-white hover:bg-sky-500'
                        }`}
                      >
                        {active
                          ? isFa
                            ? 'فعال است'
                            : 'Active'
                          : isFa
                            ? 'اعمال تصویر زمینه'
                            : 'Apply Wallpaper'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          filteredQuests.map((q) => {
            const doneTs = snap.completed[q.id];
            const tierMeta = QUEST_TIERS.find((t) => t.id === q.tier);
            return (
              <div
                key={q.id}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                  doneTs
                    ? isDark
                      ? 'bg-emerald-500/10 border-emerald-400/35'
                      : 'bg-emerald-50 border-emerald-300'
                    : isDark
                      ? 'bg-white/5 border-white/12'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <QuestBadgeSvg done={Boolean(doneTs)} color={tierMeta?.color ?? '#38BDF8'} />
                  <div className="min-w-0">
                    <div className="font-bold text-xs truncate">
                      {isFa ? q.titleFa : q.titleEn}
                    </div>
                    <div className="text-[10.5px] opacity-75 leading-snug">
                      {isFa ? q.descFa : q.descEn}
                    </div>
                  </div>
                </div>
                {doneTs ? (
                  <span className="shrink-0 px-2 py-1 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-[10px] font-bold">
                    {isFa ? 'انجام شد' : 'DONE'}
                  </span>
                ) : (
                  onJumpAction && (
                    <button
                      type="button"
                      onClick={() => onJumpAction(q.launchKey)}
                      className={`shrink-0 px-2.5 ${compact ? 'min-h-[38px]' : 'py-1'} rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[10.5px] font-semibold cursor-pointer`}
                    >
                      {isFa ? 'انجام' : 'Go'}
                    </button>
                  )
                )}
              </div>
            );
          })
        )}

        {!compact && (
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={resetAllQuests}
              className="px-3 py-1 rounded border border-rose-400/40 text-rose-500 text-[10.5px] font-semibold cursor-pointer"
            >
              {isFa ? 'بازنشانی پیشرفت ماموریت‌ها' : 'Reset Quest Progress'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const QuestsPassportApp: React.FC<{ onJumpAction?: (launchKey: string) => void }> = ({
  onJumpAction,
}) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(QUESTS_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(QUESTS_OPEN_EVENT, onOpen);
  }, []);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXp = era === 'xp';
  const isDark = (era === '10' || era === '11') && darkMode === 1;
  const isWin11 = era === '11';

  return (
    <div
      data-testid="quests-passport-app"
      className="fixed inset-0 flex items-center justify-center p-2 sm:p-4 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 30 }}
    >
      <div
        className={`pointer-events-auto flex flex-col w-[760px] max-w-[97vw] h-[590px] max-h-[88dvh] overflow-hidden shadow-2xl border ${
          isClassic
            ? 'bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
            : isXp
              ? 'bg-[#ECE9D8] border-2 border-[#0054E3] rounded-t-md'
              : isDark
                ? `bg-[#0F172A] border-white/15 ${isWin11 ? 'rounded-xl' : ''}`
                : `bg-white border-slate-300 ${isWin11 ? 'rounded-xl' : ''}`
        }`}
      >
        <div
          className="px-3 py-1.5 flex items-center justify-between shrink-0 select-none text-xs font-semibold"
          style={{
            background: isClassic
              ? '#000080'
              : isXp
                ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                : isDark
                  ? '#090F1D'
                  : '#E8EEF5',
            color: isClassic || isXp || isDark ? '#FFFFFF' : '#0F172A',
          }}
        >
          <span>{isFa ? 'ماموریت‌ها و گذرنامه موزه ویندوز' : 'Time-Traveler Quests & Passport'}</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Quests"
            className="w-6 h-6 flex items-center justify-center hover:bg-red-600 hover:text-white rounded cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
        <QuestsPassportSurface
          onJumpAction={(key) => {
            setOpen(false);
            onJumpAction?.(key);
          }}
        />
      </div>
    </div>
  );
};
