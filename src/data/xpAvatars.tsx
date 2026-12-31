import React from 'react';

export interface XpAvatarMeta {
  id: string;
  label: string;
  bg: string;
}

export const XP_AVATARS: XpAvatarMeta[] = [
  { id: 'duck', label: 'Rubber Duck', bg: 'from-sky-300 to-blue-500' },
  { id: 'knight', label: 'Chess Knight', bg: 'from-amber-300 to-orange-500' },
  { id: 'frog', label: 'Green Frog', bg: 'from-lime-300 to-emerald-600' },
  { id: 'soccer', label: 'Soccer Ball', bg: 'from-emerald-400 to-green-700' },
  { id: 'guitar', label: 'Acoustic Guitar', bg: 'from-orange-300 to-red-600' },
  { id: 'astronaut', label: 'Astronaut', bg: 'from-indigo-400 to-slate-800' },
  { id: 'skateboard', label: 'Skateboarder', bg: 'from-cyan-300 to-indigo-600' },
  { id: 'cat', label: 'Cat', bg: 'from-rose-300 to-amber-500' },
  { id: 'dog', label: 'Dog', bg: 'from-yellow-200 to-amber-600' },
  { id: 'butterfly', label: 'Butterfly', bg: 'from-fuchsia-300 to-purple-600' },
  { id: 'sunflower', label: 'Sunflower', bg: 'from-sky-400 to-cyan-600' },
  { id: 'beach', label: 'Beach', bg: 'from-sky-300 via-cyan-300 to-amber-300' },
];

export const XpAvatarSvg: React.FC<{ id: string; size?: number }> = ({ id, size = 48 }) => {
  const meta = XP_AVATARS.find((a) => a.id === id) ?? XP_AVATARS[1];

  const renderInner = () => {
    switch (id) {
      case 'duck':
        return (
          <g>
            <ellipse cx="26" cy="30" rx="11" ry="8" fill="#FACC15" stroke="#854D0E" strokeWidth="1.5" />
            <circle cx="20" cy="19" r="6" fill="#FDE047" stroke="#854D0E" strokeWidth="1.5" />
            <polygon points="14,19 9,21 15,23" fill="#F97316" />
            <circle cx="19" cy="18" r="1.3" fill="#0F172A" />
          </g>
        );
      case 'knight':
        return (
          <g>
            <path d="M16 38 L32 38 L30 33 L18 33 Z" fill="#1E293B" />
            <path d="M19 33 C19 25 22 22 18 17 L14 19 L17 12 L24 10 L29 14 L27 25 L30 33 Z" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.5" />
            <circle cx="21" cy="15" r="1.2" fill="#0F172A" />
          </g>
        );
      case 'frog':
        return (
          <g>
            <ellipse cx="24" cy="28" rx="11" ry="9" fill="#4ADE80" stroke="#14532D" strokeWidth="1.5" />
            <circle cx="18" cy="17" r="3.5" fill="#86EFAC" stroke="#14532D" strokeWidth="1.2" />
            <circle cx="30" cy="17" r="3.5" fill="#86EFAC" stroke="#14532D" strokeWidth="1.2" />
            <circle cx="18" cy="17" r="1.4" fill="#0F172A" />
            <circle cx="30" cy="17" r="1.4" fill="#0F172A" />
            <path d="M18 28 Q24 33 30 28" fill="none" stroke="#14532D" strokeWidth="1.6" />
          </g>
        );
      case 'soccer':
        return (
          <g>
            <circle cx="24" cy="24" r="12" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
            <polygon points="24,18 29,22 27,28 21,28 19,22" fill="#0F172A" />
            <path d="M24 12 L24 18 M35 20 L29 22 M31 34 L27 28 M17 34 L21 28 M13 20 L19 22" stroke="#0F172A" strokeWidth="1.3" />
          </g>
        );
      case 'guitar':
        return (
          <g>
            <path d="M29 10 L35 16 L24 27 L18 21 Z" fill="#D97706" stroke="#451A03" strokeWidth="1.3" />
            <circle cx="20" cy="30" r="8" fill="#B45309" stroke="#451A03" strokeWidth="1.5" />
            <circle cx="20" cy="30" r="2.8" fill="#451A03" />
          </g>
        );
      case 'astronaut':
        return (
          <g>
            <circle cx="24" cy="20" r="9" fill="#F8FAFC" stroke="#334155" strokeWidth="1.5" />
            <rect x="18" y="16" width="12" height="7" rx="3" fill="#0284C7" />
            <rect x="17" y="29" width="14" height="10" rx="3" fill="#E2E8F0" stroke="#334155" strokeWidth="1.3" />
          </g>
        );
      case 'skateboard':
        return (
          <g>
            <circle cx="24" cy="14" r="4" fill="#FDE68A" />
            <path d="M24 18 L24 28 L18 34 M24 28 L30 34 M16 22 L32 20" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="12" y="34" width="24" height="3.5" rx="1.7" fill="#F97316" />
          </g>
        );
      case 'cat':
        return (
          <g>
            <polygon points="14,19 16,10 21,16" fill="#FB923C" stroke="#7C2D12" strokeWidth="1.2" />
            <polygon points="34,19 32,10 27,16" fill="#FB923C" stroke="#7C2D12" strokeWidth="1.2" />
            <circle cx="24" cy="24" r="10" fill="#FDBA74" stroke="#7C2D12" strokeWidth="1.5" />
            <circle cx="20" cy="23" r="1.4" fill="#0F172A" />
            <circle cx="28" cy="23" r="1.4" fill="#0F172A" />
            <polygon points="24,26 22.5,24.5 25.5,24.5" fill="#BE123C" />
          </g>
        );
      case 'dog':
        return (
          <g>
            <ellipse cx="14" cy="24" rx="3.5" ry="7" fill="#92400E" />
            <ellipse cx="34" cy="24" rx="3.5" ry="7" fill="#92400E" />
            <circle cx="24" cy="24" r="9.5" fill="#FBBF24" stroke="#78350F" strokeWidth="1.5" />
            <circle cx="20.5" cy="22" r="1.4" fill="#0F172A" />
            <circle cx="27.5" cy="22" r="1.4" fill="#0F172A" />
            <ellipse cx="24" cy="26.5" rx="2.5" ry="1.8" fill="#0F172A" />
          </g>
        );
      case 'butterfly':
        return (
          <g>
            <ellipse cx="17" cy="20" rx="6" ry="7" fill="#F472B6" stroke="#831843" strokeWidth="1.2" />
            <ellipse cx="31" cy="20" rx="6" ry="7" fill="#F472B6" stroke="#831843" strokeWidth="1.2" />
            <ellipse cx="18" cy="30" rx="4.5" ry="5" fill="#C084FC" stroke="#581C87" strokeWidth="1.2" />
            <ellipse cx="30" cy="30" rx="4.5" ry="5" fill="#C084FC" stroke="#581C87" strokeWidth="1.2" />
            <rect x="22.8" y="15" width="2.4" height="19" rx="1.2" fill="#1E293B" />
          </g>
        );
      case 'beach':
        return (
          <g>
            <circle cx="33" cy="14" r="5" fill="#FDE047" />
            <rect x="0" y="26" width="48" height="10" fill="#0EA5E9" opacity="0.82" />
            <path d="M0 32 Q12 28 24 32 Q36 36 48 31 L48 48 L0 48 Z" fill="#FCD34D" />
            <path d="M16 38 Q18 24 21 17" stroke="#92400E" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M21 17 Q11 13 7 20" stroke="#15803D" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M21 17 Q16 8 23 11" stroke="#22C55E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M21 17 Q30 10 34 19" stroke="#16A34A" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M21 17 Q27 20 29 26" stroke="#15803D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </g>
        );
      case 'sunflower':
      default:
        return (
          <g>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <ellipse
                key={deg}
                cx="24"
                cy="12"
                rx="3.2"
                ry="6"
                fill="#FACC15"
                transform={`rotate(${deg} 24 24)`}
              />
            ))}
            <circle cx="24" cy="24" r="6.5" fill="#78350F" stroke="#451A03" strokeWidth="1.2" />
          </g>
        );
    }
  };

  return (
    <div
      className={`rounded-lg bg-gradient-to-br ${meta.bg} border-2 border-white shadow flex items-center justify-center shrink-0 overflow-hidden`}
      style={{ width: size, height: size }}
    >
      <svg width={size * 0.88} height={size * 0.88} viewBox="0 0 48 48" aria-hidden="true">
        {renderInner()}
      </svg>
    </div>
  );
};
