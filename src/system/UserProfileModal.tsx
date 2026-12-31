import React, { useEffect, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import {
  ERA_AVATARS,
  EraAvatarSvg,
  saveUserProfile,
  useUserProfile,
} from '../data/eraAvatars';
import { ERA_MUSEUM_META } from '../data/featureRegistry';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';

export interface UserProfileModalProps {
  onDownloadCollectorCard?: (targetEra?: EraId) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  onDownloadCollectorCard,
}) => {
  const era = useSystem((s) => s.era);
  const open = useRealismStore((s) => s.profileOpen);
  const setOpen = useRealismStore((s) => s.setProfileOpen);
  const lang = useRealismStore((s) => s.lang);
  const profile = useUserProfile();

  const [draftName, setDraftName] = useState(profile.displayName);
  const [draftPc, setDraftPc] = useState(profile.computerName);
  const [draftBio, setDraftBio] = useState(profile.bio);

  useEffect(() => {
    if (!open) return;
    setDraftName(profile.displayName);
    setDraftPc(profile.computerName);
    setDraftBio(profile.bio);
  }, [open, profile.displayName, profile.computerName, profile.bio]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  const isFa = lang === 'fa';
  const eraList = ERA_AVATARS[era];
  const currentAvatarId = profile.eraAvatars[era];
  const eraMeta = ERA_MUSEUM_META[era];

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';

  const cardShellClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] rounded-none'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-xl'
      : isAero
        ? 'bg-slate-900/90 text-white border border-white/50 rounded-xl backdrop-blur-xl'
        : isWin11
          ? 'bg-slate-900/95 text-slate-100 border border-white/15 rounded-2xl backdrop-blur-2xl'
          : 'bg-neutral-900/95 text-white border border-white/25 rounded-none';

  const handleSave = () => {
    saveUserProfile({
      displayName: draftName,
      computerName: draftPc,
      bio: draftBio,
    });
    setOpen(false);
  };

  return (
    <div
      data-testid="user-profile-modal"
      data-std-cursor="true"
      className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      style={{ zIndex: Z_LAYERS.flyout + 30 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        dir={isFa ? 'rtl' : 'ltr'}
        className={`w-[510px] max-w-[95vw] shadow-2xl overflow-hidden text-xs select-none ${cardShellClass}`}
      >
        <div
          className="px-3.5 py-2 text-white font-bold flex items-center justify-between"
          style={{
            background: isClassic
              ? '#000080'
              : isXP
                ? 'linear-gradient(180deg, #0058EE, #0046C7)'
                : eraMeta.gradientCss,
          }}
        >
          <span className="truncate">
            {isFa
              ? `پروفایل و آواتارهای اختصاصی ${eraMeta.nameFa}`
              : `${eraMeta.name} — Exclusive User Profile & Avatars`}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-5 h-5 rounded-xs bg-red-600/80 hover:bg-red-600 text-white font-bold cursor-pointer flex items-center justify-center"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Avatar + Display Name + PC Name */}
          <div
            className={`flex items-start gap-3.5 p-3 rounded-lg border ${
              isClassic || isXP
                ? 'bg-white border-neutral-300 text-black'
                : 'bg-white/[0.06] border-white/15 text-white'
            }`}
          >
            <div className="shrink-0 pt-1">
              <EraAvatarSvg
                era={era}
                avatarId={currentAvatarId}
                displayName={draftName}
                size={60}
              />
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="font-bold block text-[10.5px] mb-1">
                  {isFa ? 'نام نمایشی کاربر:' : 'Display Name:'}
                </label>
                <input
                  value={draftName}
                  onChange={(e) => {
                    setDraftName(e.target.value);
                    saveUserProfile({ displayName: e.target.value });
                  }}
                  maxLength={28}
                  className={`w-full px-2.5 py-1 rounded border text-xs outline-none select-text ${
                    isClassic || isXP
                      ? 'bg-white text-black border-neutral-400'
                      : 'bg-black/35 text-white border-white/25'
                  }`}
                />
              </div>

              <div>
                <label className="font-bold block text-[10.5px] mb-1">
                  {isFa ? 'نام کامپیوتر (PC Name):' : 'Computer Name:'}
                </label>
                <input
                  value={draftPc}
                  dir="ltr"
                  onChange={(e) => {
                    const up = e.target.value.toUpperCase();
                    setDraftPc(up);
                    saveUserProfile({ computerName: up });
                  }}
                  maxLength={18}
                  className={`w-full px-2.5 py-1 rounded border font-mono text-xs outline-none select-text ${
                    isClassic || isXP
                      ? 'bg-white text-black border-neutral-400'
                      : 'bg-black/35 text-white border-white/25'
                  }`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold block text-[10.5px] mb-1">
                  {isFa
                    ? 'خاطره کوتاه یا جمله یادگاری (در کارت کلکسیونی چاپ می‌شود):'
                    : 'Favorite Windows Memory / Bio (printed on Collector Card):'}
                </label>
                <input
                  value={draftBio}
                  onChange={(e) => {
                    setDraftBio(e.target.value);
                    saveUserProfile({ bio: e.target.value });
                  }}
                  maxLength={80}
                  placeholder={
                    isFa
                      ? 'مثلاً: صدای دیفرگ و تپه سبز XP همیشه یادم میمونه...'
                      : 'e.g., Late-night Winamp & bliss hills forever...'
                  }
                  className={`w-full px-2.5 py-1 rounded border text-[11px] outline-none select-text ${
                    isClassic || isXP
                      ? 'bg-white text-black border-neutral-400'
                      : 'bg-black/35 text-white border-white/25'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Era-Exclusive Avatar Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-[11px]">
                {isFa
                  ? `آواتارهای اختصاصی ${eraMeta.nameFa} (${eraList.length} مورد):`
                  : `${eraMeta.name} Exclusive Avatar Gallery (${eraList.length}):`}
              </span>
              <span className="text-[10px] opacity-70">
                {era === 'xp'
                  ? isFa
                    ? 'فقط در XP'
                    : 'XP Classic Tiles'
                  : isFa
                    ? 'مختص این نسل'
                    : 'Era-Exclusive'}
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {eraList.map((av) => {
                const selected = av.id === currentAvatarId;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() =>
                      saveUserProfile({
                        eraAvatars: {
                          ...profile.eraAvatars,
                          [era]: av.id,
                        },
                      })
                    }
                    className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                      selected
                        ? isClassic || isXP
                          ? 'bg-[#316AC5] text-white border-[#003399] scale-105 shadow'
                          : 'bg-sky-500/25 text-white border-sky-400 scale-105 shadow'
                        : isClassic || isXP
                          ? 'bg-white hover:bg-[#D6DFF7] border-neutral-300 text-black'
                          : 'bg-white/[0.06] hover:bg-white/15 border-white/15 text-slate-200'
                    }`}
                  >
                    <EraAvatarSvg
                      era={era}
                      avatarId={av.id}
                      displayName={draftName}
                      size={40}
                    />
                    <span className="text-[9.5px] truncate w-full text-center font-medium">
                      {isFa ? av.labelFa : av.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-current/15">
            {onDownloadCollectorCard ? (
              <button
                type="button"
                onClick={() => onDownloadCollectorCard(era)}
                className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer transition-colors"
              >
                {isFa
                  ? 'دانلود کارت کلکسیونی این نسل (PNG)'
                  : 'Download Era Collector Card (PNG)'}
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-md bg-[#0054E3] hover:brightness-110 text-white font-semibold cursor-pointer"
            >
              {isFa ? 'ذخیره و بستن' : 'Apply & Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
