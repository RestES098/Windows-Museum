import React, { useState } from 'react';
import { XP_AVATARS, XpAvatarSvg } from '../data/xpAvatars';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const UserProfileModal: React.FC = () => {
  const open = useRealismStore((s) => s.profileOpen);
  const setOpen = useRealismStore((s) => s.setProfileOpen);
  const userName = useRealismStore((s) => s.userName);
  const setUserName = useRealismStore((s) => s.setUserName);
  const userAvatarId = useRealismStore((s) => s.userAvatarId);
  const setUserAvatarId = useRealismStore((s) => s.setUserAvatarId);
  const lang = useRealismStore((s) => s.lang);

  const [draftName, setDraftName] = useState(userName);

  if (!open) return null;
  const isFa = lang === 'fa';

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
        className="w-[480px] max-w-[95vw] bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-xl shadow-2xl overflow-hidden text-xs select-none"
      >
        <div
          className="px-3.5 py-2 text-white font-bold flex items-center justify-between"
          style={{ background: 'linear-gradient(180deg, #0058EE, #0046C7)' }}
        >
          <span>{isFa ? 'حساب کاربری و گالری آواتارهای ویندوز XP' : 'User Accounts & Classic XP Avatar Gallery'}</span>
          <button type="button" onClick={() => setOpen(false)} className="cursor-pointer font-bold">
            ×
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-center gap-3.5 bg-white p-3 rounded border border-neutral-300">
            <XpAvatarSvg id={userAvatarId} size={56} />
            <div className="flex-1 space-y-1">
              <label className="font-bold block text-[11px]">
                {isFa ? 'نام نمایشی کاربر (در صفحه قفل و کارت PNG):' : 'Display Name (Lock Screens & PNG Passport):'}
              </label>
              <input
                value={draftName}
                onChange={(e) => {
                  setDraftName(e.target.value);
                  setUserName(e.target.value);
                }}
                className="w-full px-2.5 py-1 border border-neutral-400 rounded outline-none select-text"
              />
            </div>
          </div>

          <div>
            <div className="font-bold text-[#003399] mb-2">
              {isFa ? 'انتخاب یکی از ۱۱ آواتار کلاسیک ویندوز XP:' : 'Pick a new picture for your account (11 XP Classics):'}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {XP_AVATARS.map((av) => {
                const selected = av.id === userAvatarId;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setUserAvatarId(av.id)}
                    className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                      selected
                        ? 'bg-[#316AC5] text-white border-[#003399] scale-105'
                        : 'bg-white hover:bg-[#D6DFF7] border-neutral-300'
                    }`}
                  >
                    <XpAvatarSvg id={av.id} size={42} />
                    <span className="text-[9.5px] truncate w-full text-center font-medium">{av.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-1.5 rounded bg-[#0054E3] text-white font-semibold cursor-pointer hover:brightness-110"
            >
              {isFa ? 'ذخیره و بستن' : 'Apply & Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
