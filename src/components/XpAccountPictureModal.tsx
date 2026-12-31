import React, { useEffect, useState } from 'react';
import { playSnapPop } from '../browser/retroBrowserAudio';
import { ERA_AVATARS, saveUserProfile, useUserProfile } from '../data/eraAvatars';
import { XpAvatarSvg } from '../data/xpAvatars';
import { useSimSetting } from '../kernel/registry';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const XP_AVATAR_PICKER_EVENT = 'wes:open-xp-avatar-picker';

export function openXpAccountPictureModal(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(XP_AVATAR_PICKER_EVENT));
}

export const XpAccountPictureModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const profile = useUserProfile();
  const lang = useRealismStore((s) => s.lang);
  const [muted] = useSimSetting<number>('Muted', 0);
  const isFa = lang === 'fa';

  const [selectedId, setSelectedId] = useState<string>(profile.eraAvatars.xp || 'knight');
  const [draftName, setDraftName] = useState<string>(profile.displayName);

  useEffect(() => {
    const onOpen = () => {
      setSelectedId(profile.eraAvatars.xp || 'knight');
      setDraftName(profile.displayName);
      setOpen(true);
    };
    window.addEventListener(XP_AVATAR_PICKER_EVENT, onOpen);
    return () => window.removeEventListener(XP_AVATAR_PICKER_EVENT, onOpen);
  }, [profile.displayName, profile.eraAvatars.xp]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

  if (!open) return null;

  const avatars = ERA_AVATARS.xp;

  const handleApply = () => {
    saveUserProfile({
      displayName: draftName.trim() || profile.displayName,
      eraAvatars: { ...profile.eraAvatars, xp: selectedId },
    });
    playSnapPop(muted === 1);
    setOpen(false);
  };

  return (
    <div
      data-testid="xp-avatar-picker-modal"
      className="fixed inset-0 bg-black/45 flex items-center justify-center p-3 select-none"
      style={{ zIndex: Z_LAYERS.dock + 60, fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'Tahoma, sans-serif' }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        onPointerDown={(e) => e.stopPropagation()}
        className="w-[468px] max-w-[95vw] rounded-t-lg overflow-hidden bg-[#ECE9D8] text-black border-[3px] border-[#0054E3] shadow-2xl text-xs"
      >
        {/* Authentic XP Luna Titlebar */}
        <div
          className="h-8 px-2.5 flex items-center justify-between text-white font-bold"
          style={{ background: 'linear-gradient(180deg, #0997FF 0%, #0053EE 8%, #0050EE 40%, #06F 88%, #003DD7 100%)' }}
        >
          <span className="truncate drop-shadow-sm">
            {isFa ? 'تصویر حساب کاربری ویندوز XP' : 'User Accounts — Pick a New Picture'}
          </span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpen(false)}
            className="w-5 h-5 rounded-[3px] border border-white/80 bg-gradient-to-b from-[#FF7A66] to-[#D12F1C] text-white font-bold text-xs leading-none cursor-pointer flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Subtitle Banner */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-[#5A7EDC] via-[#486EC9] to-[#3B62BA] text-white border-b border-[#00309C]">
          <div className="text-[13px] font-bold">
            {isFa ? 'یک تصویر کلاسیک برای حساب خود انتخاب کنید' : 'Pick a new picture for your account'}
          </div>
          <div className="text-[10.5px] text-sky-100 mt-0.5">
            {isFa
              ? 'این تصویر در منوی Start، صفحه خوش‌آمدگویی و حساب‌های کاربری نمایش داده می‌شود.'
              : 'Your picture appears on the Welcome screen and Start menu.'}
          </div>
        </div>

        {/* Preview + Name Input */}
        <div className="p-4 space-y-4">
          <div className="flex items-center gap-4 p-3 rounded border border-[#919B9C] bg-white">
            <div className="p-1 rounded-lg bg-[#D6DFF7] border border-[#7DA2CE] shadow-inner shrink-0">
              <XpAvatarSvg id={selectedId} size={58} />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <label className="block text-[11px] font-bold text-[#003399]">
                {isFa ? 'نام نمایشی حساب:' : 'Account display name:'}
              </label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={28}
                className="w-full px-2 py-1 rounded-[2px] bg-white border border-[#7F9DB9] text-xs outline-none focus:border-[#0054E3] select-text"
              />
            </div>
          </div>

          {/* 8-Avatar Classic XP Gallery */}
          <div>
            <div className="text-[11px] font-bold text-[#003399] mb-2">
              {isFa ? 'گالری ۸ آواتار اصیل ویندوز XP:' : 'Classic Windows XP Picture Gallery (8 Icons):'}
            </div>
            <div className="grid grid-cols-4 gap-2.5 p-2.5 rounded border border-[#919B9C] bg-white">
              {avatars.map((av) => {
                const active = selectedId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    data-testid={`xp-avatar-opt-${av.id}`}
                    onClick={() => {
                      setSelectedId(av.id);
                      playSnapPop(muted === 1);
                    }}
                    className={`p-2 rounded flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#316AC5] text-white ring-2 ring-[#E68B2C]'
                        : 'bg-[#F8FAFC] hover:bg-[#D6DFF7] text-neutral-900 border border-[#CBD5E1]'
                    }`}
                  >
                    <XpAvatarSvg id={av.id} size={46} />
                    <span className="text-[10px] font-semibold truncate w-full text-center">
                      {isFa ? av.labelFa : av.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#E4E0CE] border-t border-[#ACA899] flex items-center justify-end gap-2">
          <button
            type="button"
            data-testid="xp-avatar-apply-btn"
            onClick={handleApply}
            className="px-4 py-1 rounded-[3px] border border-[#003C74] font-bold text-black cursor-pointer hover:brightness-95"
            style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #ECE9D8 70%, #D8D2BD 100%)' }}
          >
            {isFa ? 'تغییر تصویر' : 'Change Picture'}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-4 py-1 rounded-[3px] border border-[#7F9DB9] bg-white hover:bg-neutral-100 cursor-pointer"
          >
            {isFa ? 'انصراف' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
};
