import React, { useState } from 'react';
import { APP_META } from '../../kernel/appMeta';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useEraSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { EraStartMenu } from '../../shell/EraStartMenu';
import { EraSystemTray } from '../../shell/EraSystemTray';
import { openMovieMaker } from '../../apps/MovieMakerApp';
import { EraIcon } from '../icons';

export const WinXPShell: React.FC = () => {
  const toggleStart = useSystem((s) => s.toggleStart);

  const windows = useWindowManager((s) => s.windows);
  const activeId = useWindowManager((s) => s.activeId);
  const focus = useWindowManager((s) => s.focus);
  const minimize = useWindowManager((s) => s.minimize);
  const restore = useWindowManager((s) => s.restore);
  const minimizeAll = useWindowManager((s) => s.minimizeAll);
  const open = useWindowManager((s) => s.open);
  const [themeVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');

  const [balloonVisible, setBalloonVisible] = useState(true);

  const isOlive = themeVariant === 'Olive Green';
  const isSilver = themeVariant === 'Silver';
  const isRoyale = themeVariant === 'Royale';
  const isClassic = themeVariant === 'Windows Classic';

  const startBtnBg = isClassic
    ? '#D4D0C8'
    : isRoyale
      ? 'linear-gradient(180deg, #3ED39B 0%, #119E72 48%, #0B7A57 52%, #14A878 100%)'
      : isOlive
        ? 'linear-gradient(180deg, #F09848 0%, #DF7627 45%, #B85610 100%)'
        : 'linear-gradient(180deg, #5FD04B 0%, #3C9D2F 48%, #287A1E 100%)';

  return (
    <>
      <EraStartMenu era="xp" />

      {/* Classic Cream XP Balloon Tooltip (clickable to open Display Properties) */}
      {balloonVisible && (
        <div
          data-testid="xp-balloon-tooltip"
          role="button"
          tabIndex={0}
          onClick={() => {
            setBalloonVisible(false);
            open('controlpanel', { initialTab: 'display' }, { w: 860, h: 580 });
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setBalloonVisible(false);
              open('controlpanel', { initialTab: 'display' }, { w: 860, h: 580 });
            }
          }}
          className="fixed right-3 w-68 p-2.5 rounded-lg bg-[#FFFFE1] hover:bg-[#FFFFEE] text-black border border-black/60 shadow-lg text-[11px] select-none cursor-pointer transition-colors"
          style={{ bottom: 38, zIndex: Z_LAYERS.flyout }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold">
              <svg width="16" height="16" viewBox="0 0 16 16" className="shrink-0" aria-hidden="true">
                <circle cx="8" cy="8" r="7" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1" />
                <circle cx="8" cy="4.7" r="1.05" fill="#FFFFFF" />
                <rect x="7.1" y="6.8" width="1.8" height="4.8" rx="0.6" fill="#FFFFFF" />
              </svg>
              <span>Welcome to Windows XP ({themeVariant})</span>
            </div>
            <button
              type="button"
              aria-label="Close balloon"
              onClick={(e) => {
                e.stopPropagation();
                setBalloonVisible(false);
              }}
              className="w-4 h-4 rounded-sm border border-black/30 hover:bg-amber-200 inline-flex items-center justify-center leading-none cursor-pointer shrink-0"
            >
              ×
            </button>
          </div>
          <div className="mt-1 leading-snug text-neutral-800">
            Click here to switch between <b>Luna Blue</b>, <b>Olive Green</b>, <b>Silver</b>, <b>Royale</b>, and <b>Classic</b> themes!
          </div>
        </div>
      )}

      {/* 30px Glossy Luna / Royale / Classic Taskbar */}
      <div
        data-testid="winxp-taskbar"
        className={`fixed bottom-0 left-0 right-0 flex items-center justify-between select-none ${
          isClassic ? 'border-t-2 border-white' : ''
        }`}
        style={{
          height: ERA_CONFIG.xp.taskbar.height,
          zIndex: Z_LAYERS.taskbar,
          background: 'var(--taskbar-bg)',
          color: 'var(--taskbar-fg)',
        }}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1 h-full">
          {/* Convex Green Glossy Start Button / Classic Beveled Button */}
          <button
            type="button"
            data-testid="start-button"
            onClick={toggleStart}
            className={
              isClassic
                ? 'h-[24px] ml-1 px-2.5 flex items-center gap-1.5 text-black font-bold text-xs cursor-pointer shrink-0 border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
                : 'h-full px-3.5 rounded-r-xl flex items-center gap-1.5 text-white shadow-inner cursor-pointer shrink-0 hover:brightness-105'
            }
            style={{
              background: startBtnBg,
              boxShadow: isClassic
                ? 'inset -1px -1px 0 #808080'
                : 'inset 0 1px 1px rgba(255,255,255,0.6), 1px 0 3px rgba(0,0,0,0.35)',
            }}
          >
            <EraIcon kind="winver" size={17} />
            <span className={isClassic ? 'font-bold text-xs' : 'italic font-bold text-sm tracking-wide drop-shadow'}>
              {isClassic ? 'Start' : 'start'}
            </span>
          </button>

          {/* Authentic XP Quick Launch Strip */}
          <div
            data-testid="xp-quick-launch"
            className="hidden sm:flex items-center gap-1 px-1.5 border-l border-r border-white/25 h-[22px] shrink-0"
          >
            <button
              type="button"
              title="Show Desktop"
              onClick={minimizeAll}
              className="w-5 h-5 rounded-xs hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <rect x="2" y="3" width="12" height="9" rx="1" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1" />
                <rect x="3" y="4" width="6" height="5" fill="#FDE047" stroke="#854D0E" strokeWidth="0.7" />
              </svg>
            </button>
            <button
              type="button"
              title="Internet Explorer 6"
              onClick={() => open('browser')}
              className="w-5 h-5 rounded-xs hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <EraIcon kind="browser" size={14} />
            </button>
            <button
              type="button"
              title="Windows Media Player 10"
              onClick={() => open('mediaplayer')}
              className="w-5 h-5 rounded-xs hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <EraIcon kind="mediaplayer" size={14} />
            </button>
            <button
              type="button"
              title="Windows Movie Maker 2.1"
              onClick={() => openMovieMaker()}
              className="w-5 h-5 rounded-xs hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <rect x="2" y="3" width="12" height="10" rx="1.5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="0.9" />
                <polygon points="6.5,5.5 11.5,8 6.5,10.5" fill="#FDE047" />
              </svg>
            </button>
          </div>

          {/* Running Windows */}
          <div className="flex items-center gap-1 px-1 min-w-0 flex-1 overflow-x-auto">
            {windows.map((w) => {
              const isActive = w.id === activeId && !w.minimized;
              return (
                <button
                  key={w.id}
                  type="button"
                  data-taskbar-win={w.id}
                  data-taskbar-app={w.appId}
                  onClick={() => {
                    if (w.minimized) restore(w.id);
                    else if (isActive) minimize(w.id);
                    else focus(w.id);
                  }}
                  className={`h-[23px] px-2.5 ${isClassic ? 'rounded-none' : 'rounded'} flex items-center gap-1.5 min-w-[100px] max-w-[175px] text-xs cursor-pointer truncate`}
                  style={{
                    background: isClassic
                      ? isActive
                        ? '#FFFFFF'
                        : '#D4D0C8'
                      : isActive
                        ? isSilver
                          ? 'rgba(255, 255, 255, 0.78)'
                          : isRoyale
                            ? 'rgba(8, 30, 88, 0.62)'
                            : 'rgba(15, 45, 115, 0.58)'
                        : isSilver
                          ? 'rgba(255, 255, 255, 0.35)'
                          : 'rgba(255, 255, 255, 0.18)',
                    border: isClassic
                      ? isActive
                        ? '2px inset #808080'
                        : '2px outset #FFFFFF'
                      : isSilver
                        ? '1px solid rgba(90, 95, 110, 0.55)'
                        : '1px solid rgba(255,255,255,0.28)',
                    boxShadow: isClassic
                      ? 'none'
                      : isActive
                        ? 'inset 0 1px 3px rgba(0,0,0,0.35)'
                        : 'inset 0 1px 0 rgba(255,255,255,0.35)',
                    color: 'var(--taskbar-fg)',
                    fontWeight: isActive ? 700 : 400,
                  }}
                >
                  <EraIcon kind={APP_META[w.appId].icon} size={15} className="shrink-0" />
                  <span className="truncate">{w.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Glossy System Tray */}
        <EraSystemTray era="xp" />
      </div>
    </>
  );
};
