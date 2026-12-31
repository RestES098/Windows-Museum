import React, { useMemo, useState } from 'react';
import { APP_META } from '../kernel/appMeta';
import { openNode } from '../kernel/commands';
import { useSystem } from '../kernel/system';
import type { AppId } from '../kernel/types';
import { getDisplayName, useVFS, VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';
import { XpRoverArt } from './XpRoverCompanion';

export const EraSearchCompanion: React.FC = () => {
  const era = useSystem((s) => s.era);
  const open = useRealismStore((s) => s.searchCompanionOpen);
  const setOpen = useRealismStore((s) => s.setSearchCompanionOpen);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);
  const setBiosOpen = useRealismStore((s) => s.setBiosOpen);
  const setSetupWizardTarget = useRealismStore((s) => s.setSetupWizardTarget);

  const nodes = useVFS((s) => s.nodes);
  const [query, setQuery] = useState('');
  const [xpChar, setXpChar] = useState<'rover' | 'merlin'>('rover');

  const fileMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(nodes)
      .filter(
        (n) =>
          n.kind === 'file' &&
          n.parentId !== VFS_IDS.recycle &&
          (!q || getDisplayName(n, era).toLowerCase().includes(q)),
      )
      .slice(0, 12);
  }, [nodes, query, era]);

  const appMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = Object.values(APP_META).filter(
      (m) => m.id !== 'msgbox' && m.id !== 'filedialog' && m.id !== 'properties',
    );
    if (!q) return list.slice(0, 6);
    return list.filter(
      (m) =>
        m.title(era).toLowerCase().includes(q) ||
        m.commands.some((c) => c.toLowerCase().includes(q)),
    );
  }, [query, era]);

  if (!open) return null;

  const isXP = era === 'xp';
  const isClassic = era === '1.0' || era === '3.1' || era === '95';

  const openFile = (id: string) => {
    const node = nodes[id];
    if (!node) return;
    unlockAchievement('file-historian');
    setOpen(false);
    openNode(node);
  };

  const openApp = (appId: AppId) => {
    setOpen(false);
    useWindowManager.getState().open(appId);
  };

  return (
    <div
      data-testid="era-search-companion"
      className="fixed inset-0 bg-black/35 flex items-center justify-center p-4"
      style={{ zIndex: Z_LAYERS.flyout + 16 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[540px] max-w-[95vw] overflow-hidden text-xs select-none shadow-2xl ${
          isClassic
            ? 'bg-[#C0C0C0] text-black border-2 border-white'
            : isXP
              ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg'
              : 'bg-slate-900/92 text-slate-100 border border-white/15 rounded-2xl backdrop-blur-2xl'
        }`}
      >
        <div
          className="flex items-center justify-between px-3 py-2 font-semibold"
          style={{
            background: isXP
              ? 'linear-gradient(180deg, #0058EE 0%, #0054E3 100%)'
              : isClassic
                ? '#000080'
                : 'rgba(255,255,255,0.06)',
            color: '#FFFFFF',
          }}
        >
          <span>{isXP ? 'Search Results — Rover Companion' : 'Windows Search'}</span>
          <button type="button" onClick={() => setOpen(false)} className="cursor-pointer font-bold">
            ×
          </button>
        </div>

        <div className="flex flex-col sm:flex-row min-h-[320px]">
          {/* Left Pane (Rover in XP!) */}
          <div
            className="sm:w-52 p-3.5 flex flex-col justify-between gap-3 shrink-0"
            style={{
              background: isXP
                ? 'linear-gradient(180deg, #7BA2E7 0%, #6375D6 100%)'
                : isClassic
                  ? '#DFDFDF'
                  : 'rgba(255,255,255,0.04)',
              color: isXP ? '#FFFFFF' : undefined,
            }}
          >
            <div className="space-y-2">
              <div className="font-bold">What do you want to search for?</div>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search VFS files, yahoo, defrag..."
                className="w-full px-2.5 py-1.5 rounded bg-white text-black border border-neutral-400 outline-none select-text"
              />
              <div className="flex flex-wrap gap-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setBiosOpen(true);
                  }}
                  className="px-2 py-0.5 rounded bg-black/20 hover:bg-black/30 text-[10px] cursor-pointer"
                >
                  BIOS Setup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setSetupWizardTarget(era);
                  }}
                  className="px-2 py-0.5 rounded bg-black/20 hover:bg-black/30 text-[10px] cursor-pointer"
                >
                  Era Setup
                </button>
              </div>
            </div>

            {isXP && (
              <div className="flex flex-col items-center pt-2 gap-1.5">
                <XpRoverArt
                  character={xpChar}
                  pose={query.trim() ? 'digging' : 'talking'}
                  size={84}
                />
                <div className="text-[10px] text-white/95 font-semibold text-center">
                  {xpChar === 'rover'
                    ? query.trim()
                      ? 'Rover is digging through your VFS!'
                      : 'Rover is ready to search C:\\ & D:\\'
                    : query.trim()
                      ? 'Merlin is conjuring your files!'
                      : 'Merlin the Search Wizard'}
                </div>
                <button
                  type="button"
                  onClick={() => setXpChar((c) => (c === 'rover' ? 'merlin' : 'rover'))}
                  className="text-[10px] underline text-sky-100 hover:text-white cursor-pointer"
                >
                  Change animated character ({xpChar === 'rover' ? 'Switch to Merlin' : 'Switch to Rover'})
                </button>
              </div>
            )}
          </div>

          {/* Right Results Pane */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-3">
            <div>
              <div className="font-bold opacity-75 mb-1.5">Time-Travel VFS Files ({fileMatches.length})</div>
              <div className="space-y-1">
                {fileMatches.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => openFile(f.id)}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-sky-500/20 flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate font-medium">{getDisplayName(f, era)}</span>
                    <span className="text-[10px] opacity-65">Open</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-bold opacity-75 mb-1.5">Apps &amp; Tools ({appMatches.length})</div>
              <div className="grid grid-cols-2 gap-1">
                {appMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => openApp(m.id)}
                    className="text-left px-2.5 py-1.5 rounded bg-current/[0.06] hover:bg-sky-500/20 truncate cursor-pointer"
                  >
                    {m.title(era)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
