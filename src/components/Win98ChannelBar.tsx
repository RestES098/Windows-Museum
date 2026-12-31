/**
 * Phase 5F-2A-Final: Opt-In Windows 98 SE Active Desktop Channel Bar
 * - Strictly hidden unless toggled ON in Win 98 SE (`win98ChannelBar === true`).
 * - Docked cleanly along the right edge below ChronoDock (`zIndex: Z_LAYERS.desktop + 15`).
 * - Dark metallic 1998 beveled vertical strip launching classic sites & tour.
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useState } from 'react';
import { openEraGuidedTour } from '../apps/EraGuidedTourApp';
import { useRealismStore } from './realismStore';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { useSystemSettings } from '../system/systemSettingsStore';

interface ChannelItem {
  id: string;
  label: string;
  sub: string;
  accent: string;
  onClick: () => void;
  svg: React.ReactNode;
}

export const Win98ChannelBar: React.FC<{
  win9xEdition: '95' | '98';
  dockClearance?: number;
}> = ({ win9xEdition, dockClearance = 0 }) => {
  const era = useSystem((s) => s.era);
  const { settings, update } = useSystemSettings();
  const isFa = useRealismStore((s) => s.lang) === 'fa';
  const [weatherOpen, setWeatherOpen] = useState(false);

  if (era !== '95' || win9xEdition !== '98' || !settings.win98ChannelBar) return null;

  const openBrowserUrl = (url: string) => {
    useWindowManager.getState().open('browser', { url });
  };

  const channels: ChannelItem[] = [
    {
      id: 'ie5',
      label: 'IE 5 Guide',
      sub: 'Portal',
      accent: '#2563EB',
      onClick: () => openBrowserUrl('http://www.yahoo.com'),
      svg: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1" />
          <path d="M4.5 9.2c2.2 1.2 6.8-.4 8.5-3.2" stroke="#FDE047" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: 'classic',
      label: 'Classic Web',
      sub: 'CERN 1993',
      accent: '#0891B2',
      onClick: () => openBrowserUrl('http://info.cern.ch'),
      svg: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#67E8F9" strokeWidth="1.3" aria-hidden="true">
          <circle cx="8" cy="8" r="5.8" />
          <ellipse cx="8" cy="8" rx="2.6" ry="5.8" />
          <line x1="2.4" y1="8" x2="13.6" y2="8" />
        </svg>
      ),
    },
    {
      id: 'yahoo',
      label: 'Yahoo! 1998',
      sub: 'Directory',
      accent: '#DC2626',
      onClick: () => openBrowserUrl('http://www.yahoo.com'),
      svg: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="#991B1B" stroke="#FCA5A5" strokeWidth="0.9" />
          <path d="M4.5 5.2L8 8.8l3.5-3.6M8 8.8v3.2" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: 'geocities',
      label: 'GeoCities 99',
      sub: 'Homestead',
      accent: '#D97706',
      onClick: () => openBrowserUrl('http://www.geocities.com'),
      svg: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <polygon points="8,2 14,7 12,7 12,13.5 4,13.5 4,7 2,7" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="0.8" />
          <rect x="6.5" y="9" width="3" height="4.5" fill="#78350F" />
        </svg>
      ),
    },
    {
      id: 'news',
      label: 'Museum News',
      sub: 'Win 98 Tour',
      accent: '#16A34A',
      onClick: () => openEraGuidedTour(),
      svg: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="2" y="2.5" width="12" height="11" fill="#E5E7EB" stroke="#374151" strokeWidth="1" />
          <line x1="4" y1="5.5" x2="12" y2="5.5" stroke="#111827" strokeWidth="1.4" />
          <line x1="4" y1="8.2" x2="9" y2="8.2" stroke="#4B5563" strokeWidth="1.2" />
          <line x1="4" y1="10.8" x2="11" y2="10.8" stroke="#4B5563" strokeWidth="1.2" />
        </svg>
      ),
    },
    {
      id: 'weather',
      label: 'Weather 1998',
      sub: 'Satellite',
      accent: '#0284C7',
      onClick: () => setWeatherOpen((v) => !v),
      svg: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="6.2" cy="6.2" r="3" fill="#FACC15" />
          <path d="M5.5 12h6.8a2.2 2.2 0 0 0 .2-4.4 3.2 3.2 0 0 0-6.1-.8A2.5 2.5 0 0 0 5.5 12Z" fill="#E2E8F0" />
        </svg>
      ),
    },
  ];

  return (
    <aside
      data-testid="win98-channel-bar"
      aria-label="Active Desktop Channel Bar"
      className="fixed right-2.5 w-[142px] bg-[#1F2329] text-white border-t-2 border-l-2 border-[#4B5563] border-r-2 border-b-2 border-r-black border-b-black shadow-[4px_4px_12px_rgba(0,0,0,0.5)] select-none flex flex-col"
      style={{
        top: Math.max(96, dockClearance + 14),
        zIndex: Z_LAYERS.desktop + 15,
        fontFamily: 'Tahoma, "MS Sans Serif", Arial, sans-serif',
      }}
    >
      {/* Top Beveled Metallic Header */}
      <div className="px-2 py-1 bg-gradient-to-r from-[#0B1F4A] to-[#1D4E89] flex items-center justify-between border-b border-black">
        <span className="text-[10.5px] font-bold tracking-wide">
          {isFa ? 'کانال‌ها' : 'Channels'}
        </span>
        <button
          type="button"
          data-testid="win98-channel-bar-close"
          onClick={() => update({ win98ChannelBar: false })}
          title={isFa ? 'بستن نوار کانال' : 'Close Channel Bar'}
          className="w-4 h-4 bg-[#C0C0C0] hover:bg-white text-black border border-black text-[10px] leading-none flex items-center justify-center font-bold cursor-pointer"
        >
          ×
        </button>
      </div>

      {/* Embossed Channel Tiles */}
      <div className="p-1.5 space-y-1">
        {channels.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={ch.onClick}
            className="w-full px-2 py-1.5 bg-[#2B313A] hover:bg-[#3A4352] border-t border-l border-[#525D6D] border-r border-b border-r-black border-b-black flex items-center gap-2 text-start cursor-pointer transition-colors"
            style={{ borderLeftColor: ch.accent, borderLeftWidth: 3 }}
          >
            <span className="shrink-0">{ch.svg}</span>
            <span className="min-w-0 leading-tight">
              <span className="block text-[10.5px] font-bold truncate">{ch.label}</span>
              <span className="block text-[9px] text-slate-300 truncate">{ch.sub}</span>
            </span>
          </button>
        ))}
      </div>

      {weatherOpen && (
        <div className="mx-1.5 mb-1.5 p-2 bg-[#0F172A] border border-sky-400/40 text-[10px] space-y-0.5">
          <div className="font-bold text-sky-300">Redmond · 1998 Feed</div>
          <div className="text-white">22°C · Clear Skies</div>
          <div className="text-slate-400">Wind: 8 km/h NW</div>
        </div>
      )}
    </aside>
  );
};
