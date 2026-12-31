/**
 * Phase 5A-F4: Authentic Modern Explorers (Win 8/8.1, Win 10 & Win 11 Multi-Tab Mica)
 * Zero Unicode emojis — authentic Ribbon View checkboxes (Extensions & Hidden items),
 * Fluent 2 View dropdown, full Dark Mode in Win 10/11, working Win 11 Tabs (+ / x),
 * real C:/D: Optical/E: USB cards matching section count!
 */
import React, { useEffect, useState } from 'react';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import {
  detectSpecialFolderKind,
  EraFileIcon,
  EraSpecialFolderIcon,
} from '../../components/EraFileIcons';
import { useUserProfile } from '../../data/eraAvatars';
import { useSimSetting } from '../../kernel/registry';
import type { VFSNode } from '../../kernel/types';
import { getDisplayName, VFS_IDS } from '../../kernel/vfs';
import { isImageNode, VFS_PARTITION_D_ID, VFS_PARTITION_E_ID, VFS_ROOT_E_ID } from '../../system/vfsStore';
import {
  AeroCapacityBar,
  OpticalDriveSVG,
  UsbDriveSVG,
  Win10DriveSVG,
  Win11DriveSVG,
} from './explorerArt';
import { makeExplorerLongPressProps, type ExplorerController } from './types';

function renderModernItems(ctrl: ExplorerController, dark: boolean, rounded: boolean) {
  if (ctrl.items.length === 0) {
    return <div className="p-6 text-xs opacity-60">This folder is empty.</div>;
  }
  return (
    <div className="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 content-start">
      {ctrl.items.map((item) => {
        const selected = ctrl.selectedIds?.includes(item.id) ?? ctrl.selectedId === item.id;
        const cutGhosted = ctrl.cutIds?.includes(item.id) ?? false;
        const isHidden = Boolean(item.props?.hiddenSystem);
        const raw = getDisplayName(item, ctrl.era);
        const label = ctrl.formatLabel ? ctrl.formatLabel(raw, item.kind) : raw;
        const lp = makeExplorerLongPressProps((cx, cy) => {
          const fake = { clientX: cx, clientY: cy, preventDefault() {}, stopPropagation() {} } as unknown as React.MouseEvent;
          ctrl.openContextMenu(fake, item);
        });
        return (
          <div
            key={item.id}
            data-vfs-item-id={item.id}
            onClick={(e) => {
              if (lp.didFireLongPress()) return;
              e.stopPropagation();
              ctrl.setSelectedId(item.id);
              if (ctrl.singleClickOpen && !isHidden) ctrl.handleItemOpen(item);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (!ctrl.singleClickOpen && !isHidden) ctrl.handleItemOpen(item);
            }}
            onContextMenu={(e) => ctrl.openContextMenu(e, item)}
            onTouchStart={lp.onTouchStart}
            onTouchMove={lp.onTouchMove}
            onTouchEnd={lp.onTouchEnd}
            onTouchCancel={lp.onTouchCancel}
            className={`flex flex-col items-center p-2 border cursor-pointer transition-colors group ${
              cutGhosted || isHidden ? 'opacity-55' : ''
            } ${rounded ? 'rounded-md' : 'rounded-none'} ${
              selected
                ? 'bg-[#0078D4]/20 border-[#0078D4]'
                : dark
                  ? 'border-transparent hover:bg-white/10'
                  : 'border-transparent hover:bg-[#0078D4]/10'
            }`}
          >
            {item.id === VFS_IDS.rootD ? (
              <OpticalDriveSVG size={40} modern />
            ) : item.kind === 'drive' ? (
              rounded ? (
                <Win11DriveSVG hasWinBadge={item.id === VFS_IDS.rootC} size={40} />
              ) : (
                <Win10DriveSVG hasWinBadge={item.id === VFS_IDS.rootC} size={40} />
              )
            ) : item.kind === 'folder' ? (
              <EraSpecialFolderIcon
                era={ctrl.era}
                folderKind={detectSpecialFolderKind(item)}
                populated={Object.values(ctrl.nodes).some((n) => n.parentId === item.id)}
                size={38}
              />
            ) : (
              <EraFileIcon era={ctrl.era} node={item} size={36} />
            )}
            {ctrl.renamingId === item.id ? (
              <input
                autoFocus
                value={ctrl.renameDraft}
                onChange={(e) => ctrl.setRenameDraft(e.target.value)}
                onBlur={() => ctrl.commitRename(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') ctrl.commitRename(item.id);
                  if (e.key === 'Escape') ctrl.cancelRename();
                }}
                className="w-full mt-1 px-1 text-[11px] bg-white text-black border border-[#0078D4] outline-none"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className={`mt-1 text-[11px] text-center leading-tight line-clamp-2 w-full ${ctrl.singleClickOpen ? 'group-hover:underline' : ''}`}>
                {label}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

const TinyPcIcon: React.FC = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="shrink-0">
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M8 21h8M12 17v4" />
  </svg>
);

const PushpinSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#0078D4" strokeWidth="1.4" aria-hidden="true" className="shrink-0">
    <path d="M5.5 2.5h5l-.8 4.2 2.3 2.3H4l2.3-2.3-.8-4.2z" fill="#0078D4" fillOpacity="0.2" strokeLinejoin="round" />
    <path d="M8 9v5" strokeLinecap="round" />
  </svg>
);

const DetailsViewSvg: React.FC = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M2 3.5h12M2 8h12M2 12.5h12" strokeLinecap="round" />
  </svg>
);

const IconsViewSvg: React.FC = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <rect x="2" y="2" width="5" height="5" rx="0.6" />
    <rect x="9" y="2" width="5" height="5" rx="0.6" />
    <rect x="2" y="9" width="5" height="5" rx="0.6" />
    <rect x="9" y="9" width="5" height="5" rx="0.6" />
  </svg>
);

const DriveCNavSvg: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
    <path d="M2 5.5L3.8 3.5h8.4L14 5.5v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-6Z" fill="#CBD5E1" stroke="#475569" strokeWidth="1" strokeLinejoin="round" />
    <rect x="2.6" y="7" width="10.8" height="4.8" rx="0.6" fill="#64748B" />
    <circle cx="11.2" cy="9.4" r="0.8" fill="#38BDF8" />
    <rect x="3.8" y="4.1" width="1.6" height="1.4" fill="#0078D4" />
    <rect x="5.7" y="4.1" width="1.6" height="1.4" fill="#38BDF8" />
  </svg>
);

const DriveDNavSvg: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
    <circle cx="8" cy="8" r="6" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
    <path d="M8 2a6 6 0 0 1 5.2 3L8 8Z" fill="#93C5FD" opacity="0.65" />
    <path d="M8 14a6 6 0 0 1-5.2-3L8 8Z" fill="#C4B5FD" opacity="0.55" />
    <circle cx="8" cy="8" r="2.1" fill="#F8FAFC" stroke="#475569" strokeWidth="0.9" />
    <circle cx="8" cy="8" r="0.8" fill="#334155" />
  </svg>
);

const UsbNavSvg: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
    <rect x="1.5" y="5" width="9" height="6" rx="1.2" fill="#0284C7" stroke="#0C4A6E" strokeWidth="0.9" />
    <rect x="10.5" y="5.8" width="4" height="4.4" rx="0.5" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
    <rect x="11.6" y="6.8" width="1.8" height="0.8" fill="#475569" />
    <rect x="11.6" y="8.4" width="1.8" height="0.8" fill="#475569" />
    <circle cx="4" cy="8" r="0.9" fill="#BAE6FD" />
  </svg>
);

const NavBackSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M13 8H3M7.5 3.5L3 8l4.5 4.5" />
  </svg>
);

const NavForwardSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8h10M8.5 3.5L13 8l-4.5 4.5" />
  </svg>
);

const NavUpSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
  </svg>
);

const BreadcrumbBar: React.FC<{
  ctrl: ExplorerController;
  era: '10' | '11';
  dark: boolean;
  rounded: boolean;
  displayName: string;
  specialView?: 'home' | 'gallery' | 'folder';
  onExitSpecial?: () => void;
}> = ({ ctrl, era, dark, rounded, displayName, specialView, onExitSpecial }) => {
  const [editing, setEditing] = useState(false);

  const crumbs: Array<{ id: string; label: string; isSpecial?: boolean }> = [];
  if (specialView === 'home') {
    crumbs.push({ id: '__home__', label: 'Home', isSpecial: true });
  } else if (specialView === 'gallery') {
    crumbs.push({ id: '__gallery__', label: 'Gallery', isSpecial: true });
  } else {
    crumbs.push({ id: VFS_IDS.computer, label: 'This PC' });
    const chain: Array<{ id: string; label: string }> = [];
    let curId: string | null = ctrl.currentId;
    let guard = 0;
    while (curId && curId !== VFS_IDS.computer && guard < 12) {
      guard += 1;
      const node: VFSNode | undefined = ctrl.nodes[curId];
      if (!node) break;
      let label =
        curId === VFS_IDS.rootC
          ? 'Windows (C:)'
          : curId === VFS_IDS.rootD
            ? ctrl.storageSpec?.opticalLabel || 'Museum Disc (D:)'
            : curId === VFS_ROOT_E_ID
              ? ctrl.storageSpec?.usbLabel || 'Museum USB (E:)'
              : getDisplayName(node, era);
      if (label.toLowerCase() === 'user' && displayName.trim()) {
        label = displayName.trim();
      }
      chain.unshift({ id: curId, label });
      curId = node.parentId ?? null;
    }
    crumbs.push(...chain);
  }

  if (editing) {
    return (
      <form
        onSubmit={(e) => {
          ctrl.handleAddressSubmit(e);
          setEditing(false);
        }}
        className={`flex-1 flex items-center gap-2 px-2.5 py-1 border ${
          rounded ? 'rounded-lg' : 'rounded-none'
        } ${dark ? 'bg-[#1F1F24] border-[#38BDF8]' : 'bg-white border-[#0067C0]'}`}
      >
        <TinyPcIcon />
        <input
          autoFocus
          value={ctrl.addressDraft}
          onChange={(e) => ctrl.setAddressDraft(e.target.value)}
          onBlur={() => setEditing(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setEditing(false);
          }}
          className="flex-1 bg-transparent outline-none text-[11.5px] select-text"
        />
      </form>
    );
  }

  return (
    <div
      data-testid={`explorer-breadcrumb-${era}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        setEditing(true);
      }}
      title="Click empty space to edit path"
      className={`flex-1 min-w-0 flex items-center gap-1 px-2.5 py-1 border cursor-text overflow-x-auto ${
        rounded ? 'rounded-lg' : 'rounded-none'
      } ${
        dark ? 'bg-[#1F1F24] border-white/12' : era === '11' ? 'bg-[#F3F4F6] border-black/8' : 'bg-white border-[#CCCCCC]'
      }`}
    >
      <TinyPcIcon />
      {crumbs.map((c, idx) => (
        <React.Fragment key={c.id}>
          {idx > 0 && (
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="opacity-45 shrink-0" aria-hidden="true">
              <path d="M4.5 2.5L8 6l-3.5 3.5" />
            </svg>
          )}
          <button
            type="button"
            onClick={() => {
              if (c.isSpecial) return;
              onExitSpecial?.();
              ctrl.navigateTo(c.id);
            }}
            className={`px-1.5 py-0.5 rounded text-[11px] whitespace-nowrap cursor-pointer transition-colors ${
              idx === crumbs.length - 1 ? 'font-semibold' : 'opacity-80 hover:opacity-100 hover:bg-current/10'
            }`}
          >
            {c.label}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
};

const HomeHouseSvg: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#0067C0" strokeWidth="1.5" aria-hidden="true" className="shrink-0">
    <path d="M2 7.2L8 2.2l6 5v6.3a.8.8 0 0 1-.8.8H9.8V10H6.2v4.3H2.8a.8.8 0 0 1-.8-.8Z" strokeLinejoin="round" />
  </svg>
);

const GalleryPhotoSvg: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#0284C7" strokeWidth="1.4" aria-hidden="true" className="shrink-0">
    <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
    <circle cx="5.6" cy="6" r="1.3" fill="#0284C7" />
    <path d="M2.5 11.8l3.5-3.4 2.5 2.4 2.4-2.2 2.6 3.2" strokeLinejoin="round" />
  </svg>
);

const FOLDER_CARDS: Array<{
  label: string;
  variant: 'desktop' | 'documents' | 'downloads' | 'music' | 'pictures' | 'videos';
  target: string;
}> = [
  { label: 'Desktop', variant: 'desktop', target: VFS_IDS.desktop },
  { label: 'Documents', variant: 'documents', target: VFS_IDS.documents },
  { label: 'Downloads', variant: 'downloads', target: VFS_IDS.documents },
  { label: 'Music', variant: 'music', target: VFS_IDS.documents },
  { label: 'Pictures', variant: 'pictures', target: VFS_IDS.pictures },
  { label: 'Videos', variant: 'videos', target: VFS_IDS.documents },
];

/* ============================================================================
 * 7. WINDOWS 8 / 8.1 — THIS PC (Flat Metro Ribbon with Real View Checkboxes)
 * ========================================================================== */
export const Win8Explorer: React.FC<{ ctrl: ExplorerController }> = ({ ctrl }) => {
  const [ribbonTab, setRibbonTab] = useState<'computer' | 'view'>('computer');
  const [win8Edition, setWin8Edition] = useState<'8' | '8.1'>(() => {
    try {
      return sessionStorage.getItem('wes.win8Edition') === '8' ? '8' : '8.1';
    } catch {
      return '8.1';
    }
  });

  useEffect(() => {
    const onEd = (ev: Event) => {
      const next = (ev as CustomEvent<'8' | '8.1'>).detail;
      if (next === '8' || next === '8.1') setWin8Edition(next);
    };
    window.addEventListener('wes:win8-edition', onEd);
    return () => window.removeEventListener('wes:win8-edition', onEd);
  }, []);

  const spec = ctrl.storageSpec;
  const computerLabel = win8Edition === '8' ? 'Computer' : 'This PC';
  const isRoot = ctrl.currentId === VFS_IDS.computer;
  const driveCount = 1 + (spec?.hasHardDiskD ? 1 : 0) + (spec?.hasHardDiskE ? 1 : 0) + (spec?.hasOpticalD ? 1 : 0) + (spec?.hasUsbE ? 1 : 0);
  const _win8Keep = driveCount; void _win8Keep;

  return (
    <div
      data-testid="explorer-win8"
      className="flex-1 flex flex-col bg-white text-neutral-900 text-xs select-none"
      style={{ fontFamily: '"Segoe UI", system-ui, sans-serif' }}
      onContextMenu={(e) => ctrl.openContextMenu(e)}
    >
      {/* Flat Ribbon Tabs */}
      <div className="flex items-center gap-1 px-2 pt-1 bg-white border-b border-[#DADBDC] text-[11px]">
        <button type="button" onClick={ctrl.createNewFolder} className="px-3 py-1 bg-[#1979CA] text-white font-medium cursor-pointer">
          File
        </button>
        <button
          type="button"
          onClick={() => setRibbonTab('computer')}
          className={`px-3 py-1 border border-b-0 cursor-pointer ${
            ribbonTab === 'computer' ? 'bg-[#F5F6F7] border-[#DADBDC] font-semibold -mb-px pb-1.5' : 'border-transparent hover:bg-neutral-100'
          }`}
        >
          Computer
        </button>
        <button
          type="button"
          onClick={() => setRibbonTab('view')}
          className={`px-3 py-1 border border-b-0 cursor-pointer ${
            ribbonTab === 'view' ? 'bg-[#F5F6F7] border-[#DADBDC] font-semibold -mb-px pb-1.5' : 'border-transparent hover:bg-neutral-100'
          }`}
        >
          View
        </button>
      </div>

      {/* Authentic Metro Ribbon Panel (Zero Emojis) */}
      <div className="flex items-center gap-3 px-3 py-2 bg-[#F5F6F7] border-b border-[#DADBDC] text-[11px] overflow-x-auto">
        {ribbonTab === 'computer' ? (
          <>
            <button
              type="button"
              onClick={() => ctrl.openDriveProperties?.({ letter: ctrl.selectedId === VFS_IDS.rootD ? 'D' : 'C', label: ctrl.selectedId === VFS_IDS.rootD ? spec?.opticalLabel || 'WIN8_DVD (D:)' : 'Local Disk (C:)' })}
              className="px-2.5 py-1 hover:bg-[#CDE6F7] border border-transparent hover:border-[#92C0E0] cursor-pointer font-medium"
            >
              Properties
            </button>
            <button type="button" onClick={ctrl.createNewFolder} className="px-2.5 py-1 hover:bg-[#CDE6F7] cursor-pointer">
              New folder
            </button>
            <button type="button" onClick={ctrl.openControlPanel} className="px-2.5 py-1 hover:bg-[#CDE6F7] cursor-pointer">
              Open Control Panel
            </button>
            <button type="button" onClick={ctrl.openProgramsFeatures} className="px-2.5 py-1 hover:bg-[#CDE6F7] cursor-pointer hidden sm:inline">
              Uninstall a program
            </button>
            <button type="button" onClick={ctrl.openSystemProperties} className="px-2.5 py-1 hover:bg-[#CDE6F7] cursor-pointer">
              System properties
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1 border-r border-slate-300 pr-3">
              {(['icons', 'list', 'details'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => ctrl.setViewMode(m)}
                  className={`px-2 py-1 border cursor-pointer capitalize ${
                    ctrl.viewMode === m ? 'bg-[#CDE6F7] border-[#92C0E0] font-semibold' : 'border-transparent hover:bg-[#E5F3FF]'
                  }`}
                >
                  {m === 'icons' ? 'Large icons' : m}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
              <input type="checkbox" checked={Boolean(ctrl.showFileExtensions)} onChange={() => ctrl.toggleFileExtensions?.()} />
              <span>File name extensions</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
              <input type="checkbox" checked={Boolean(ctrl.showHiddenFiles)} onChange={() => ctrl.toggleHiddenFiles?.()} />
              <span>Hidden items</span>
            </label>
          </>
        )}
      </div>

      {/* Nav & Search */}
      <div className="flex items-center gap-2 px-2.5 py-1.5 border-b border-[#E5E5E5] bg-white">
        <button type="button" disabled={!ctrl.canBack} onClick={ctrl.goBack} aria-label="Back" className="p-1 hover:bg-neutral-200 disabled:opacity-35 cursor-pointer flex items-center justify-center"><NavBackSvg /></button>
        <button type="button" disabled={!ctrl.canForward} onClick={ctrl.goForward} aria-label="Forward" className="p-1 hover:bg-neutral-200 disabled:opacity-35 cursor-pointer flex items-center justify-center"><NavForwardSvg /></button>
        <button type="button" disabled={!ctrl.canUp} onClick={ctrl.goUp} aria-label="Up" className="p-1 hover:bg-neutral-200 disabled:opacity-35 cursor-pointer flex items-center justify-center"><NavUpSvg /></button>
        <form onSubmit={ctrl.handleAddressSubmit} className="flex-1 flex items-center border border-[#CCCCCC] px-2 py-0.5 gap-1.5">
          <TinyPcIcon />
          <input value={ctrl.addressDraft} onChange={(e) => ctrl.setAddressDraft(e.target.value)} className="flex-1 bg-transparent outline-none text-[11px] select-text" />
        </form>
        <input value={ctrl.searchQuery} onChange={(e) => ctrl.setSearchQuery(e.target.value)} placeholder={`Search ${computerLabel}`} className="w-36 px-2 py-0.5 border border-[#CCCCCC] text-[11px] outline-none select-text" />
      </div>

      <AdaptiveDrawerLayout
        era="8"
        drawerTitle="Navigation"
        sidebarWidthClass="w-48"
        sidebar={
          <div className="w-full sm:w-44 shrink-0 border-r border-[#E5E5E5] p-2 space-y-1.5 text-[11px]">
            <div className="font-semibold text-neutral-600 px-1">Favorites</div>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.desktop)} className="block w-full text-left pl-4 py-0.5 hover:bg-[#E5F3FF] cursor-pointer">Desktop</button>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.computer)} className={`flex items-center gap-1.5 w-full text-left px-1 py-0.5 font-semibold cursor-pointer ${isRoot ? 'bg-[#CCE8FF]' : 'hover:bg-[#E5F3FF]'}`}>
              <TinyPcIcon />
              <span>{computerLabel}</span>
            </button>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.rootC)} className="flex items-center gap-1.5 w-full text-left pl-3 py-0.5 hover:bg-[#E5F3FF] cursor-pointer">
              <DriveCNavSvg />
              <span className="truncate">Local Disk (C:)</span>
            </button>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.rootD)} className="flex items-center gap-1.5 w-full text-left pl-3 py-0.5 hover:bg-[#E5F3FF] cursor-pointer">
              <DriveDNavSvg />
              <span className="truncate">{spec?.opticalLabel || 'WIN8_DVD (D:)'}</span>
            </button>
            {spec?.hasUsbE && (
              <button
                type="button"
                onClick={() => {
                  if (ctrl.nodes[VFS_ROOT_E_ID]) ctrl.navigateTo(VFS_ROOT_E_ID);
                  else ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel });
                }}
                onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'G')}
                className="flex items-center gap-1.5 w-full text-left pl-3 py-0.5 hover:bg-[#E5F3FF] cursor-pointer"
              >
                <UsbNavSvg />
                <span className="truncate">{spec.usbLabel || 'Museum USB (E:)'}</span>
              </button>
            )}
          </div>
        }
      >
        <div className="flex-1 overflow-y-auto p-4 min-w-0" onClick={() => ctrl.setSelectedId(null)}>
          {isRoot ? (
            <div className="space-y-5">
              <div>
                <div className="font-semibold text-[#1E395B] mb-2">▾ Folders (6)</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {FOLDER_CARDS.map((f) => (
                    <button key={f.label} type="button" onDoubleClick={() => ctrl.navigateTo(f.target)} className="flex items-center gap-2.5 p-1.5 hover:bg-[#E5F3FF] text-left cursor-pointer">
                      <EraSpecialFolderIcon era="8" folderKind={f.variant} populated size={30} />
                      <span>{f.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-semibold text-[#1E395B] mb-2">▾ Devices and drives ({driveCount})</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_IDS.rootC); }}
                    onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootC)}
                    onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'C')}
                    className={`flex items-center gap-3 p-2 cursor-pointer ${ctrl.selectedId === VFS_IDS.rootC ? 'bg-[#CCE8FF]' : 'hover:bg-[#E5F3FF]'}`}
                  >
                    <Win10DriveSVG hasWinBadge size={40} />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="truncate">Local Disk (C:)</div>
                      <AeroCapacityBar pct={spec?.cUsedPct ?? 36} flat />
                      <div className="text-[11px] text-neutral-500">{spec?.cSummaryLabel ?? '82.6 GB free of 128 GB'}</div>
                    </div>
                  </div>
                  {spec?.hasHardDiskD && (
                    <div
                      onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_PARTITION_D_ID); }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_D_ID)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'D')}
                      className={`flex items-center gap-3 p-2 cursor-pointer ${ctrl.selectedId === VFS_PARTITION_D_ID ? 'bg-[#CCE8FF]' : 'hover:bg-[#E5F3FF]'}`}
                    >
                      <Win10DriveSVG size={40} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="truncate">{spec.dDriveTitle}</div>
                        <AeroCapacityBar pct={spec.dUsedPct} flat />
                        <div className="text-[11px] text-neutral-500">{spec.dSummaryLabel}</div>
                      </div>
                    </div>
                  )}
                  {spec?.hasHardDiskE && (
                    <div
                      onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_PARTITION_E_ID); }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_E_ID)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'E')}
                      className={`flex items-center gap-3 p-2 cursor-pointer ${ctrl.selectedId === VFS_PARTITION_E_ID ? 'bg-[#CCE8FF]' : 'hover:bg-[#E5F3FF]'}`}
                    >
                      <Win10DriveSVG size={40} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="truncate">{spec.eDriveTitle}</div>
                        <AeroCapacityBar pct={spec.eUsedPct} flat />
                        <div className="text-[11px] text-neutral-500">{spec.eSummaryLabel}</div>
                      </div>
                    </div>
                  )}
                  <div
                    onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_IDS.rootD); }}
                    onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootD)}
                    onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'F')}
                    className={`flex items-center gap-3 p-2 cursor-pointer ${ctrl.selectedId === VFS_IDS.rootD ? 'bg-[#CCE8FF]' : 'hover:bg-[#E5F3FF]'}`}
                  >
                    <OpticalDriveSVG size={40} modern />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="truncate">{spec?.opticalLabel || 'WIN8_DVD (F:)'}</div>
                      <AeroCapacityBar pct={spec?.opticalUsedPct ?? 81} flat />
                      <div className="text-[11px] text-neutral-500">DVD-RW · {spec?.opticalSizeLabel ?? '3.8 GB / 4.7 GB'}</div>
                    </div>
                  </div>
                  {spec?.hasUsbE && (
                    <div
                      onDoubleClick={() => ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel })}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'G')}
                      className="flex items-center gap-3 p-2 hover:bg-[#E5F3FF] cursor-pointer"
                    >
                      <UsbDriveSVG size={40} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="truncate">{spec.usbLabel}</div>
                        <AeroCapacityBar pct={spec.usbUsedPct} flat />
                        <div className="text-[11px] text-neutral-500">Removable · {spec.usbSizeLabel}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            renderModernItems(ctrl, false, false)
          )}
        </div>
      </AdaptiveDrawerLayout>

      <div className="flex items-center justify-between px-3 py-1 border-t border-[#E5E5E5] bg-white text-[11px] text-neutral-600">
        <span>{isRoot ? `${6 + driveCount} items` : ctrl.statusText}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Details view"
            aria-label="Details view"
            onClick={() => ctrl.setViewMode('details')}
            className={`p-1 border cursor-pointer ${ctrl.viewMode === 'details' ? 'bg-[#CCE8FF] border-[#92C0E0]' : 'border-transparent hover:bg-neutral-200'}`}
          >
            <DetailsViewSvg />
          </button>
          <button
            type="button"
            title="Icons view"
            aria-label="Icons view"
            onClick={() => ctrl.setViewMode('icons')}
            className={`p-1 border cursor-pointer ${ctrl.viewMode === 'icons' ? 'bg-[#CCE8FF] border-[#92C0E0]' : 'border-transparent hover:bg-neutral-200'}`}
          >
            <IconsViewSvg />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 8. WINDOWS 10 — THIS PC (Full Dark Mode + Authentic View Ribbon Checkboxes)
 * ========================================================================== */
export const Win10Explorer: React.FC<{ ctrl: ExplorerController }> = ({ ctrl }) => {
  const win10Profile = useUserProfile();
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const dark = darkMode === 1 || Boolean(ctrl.darkMode);
  const [ribbonTab, setRibbonTab] = useState<'computer' | 'view'>('computer');
  const [ribbonOpen, setRibbonOpen] = useState(true);
  const spec = ctrl.storageSpec;
  const isRoot = ctrl.currentId === VFS_IDS.computer;
  const driveCount = 1 + (spec?.hasHardDiskD ? 1 : 0) + (spec?.hasHardDiskE ? 1 : 0) + (spec?.hasOpticalD ? 1 : 0) + (spec?.hasUsbE ? 1 : 0);
  const _win8Keep = driveCount; void _win8Keep;

  return (
    <div
      data-testid="explorer-win10"
      className={`flex-1 flex flex-col text-xs select-none ${dark ? 'bg-[#191919] text-slate-100' : 'bg-white text-neutral-900'}`}
      style={{ fontFamily: '"Segoe UI", system-ui, sans-serif' }}
      onContextMenu={(e) => ctrl.openContextMenu(e)}
    >
      <div className={`flex items-center justify-between px-2 pt-1 border-b text-[11px] ${dark ? 'bg-[#202020] border-white/10' : 'bg-white border-[#E5E5E5]'}`}>
        <div className="flex items-center gap-1">
          <button type="button" onClick={ctrl.createNewFolder} className="px-3 py-1 bg-[#0066B4] text-white cursor-pointer">File</button>
          <button
            type="button"
            onClick={() => { setRibbonTab('computer'); setRibbonOpen(true); }}
            className={`px-3 py-1 border border-b-0 cursor-pointer ${
              ribbonTab === 'computer' && ribbonOpen
                ? dark ? 'bg-[#2B2B2B] border-white/10 font-semibold' : 'bg-[#F5F6F7] border-[#DADBDC] font-semibold'
                : 'border-transparent hover:bg-current/5'
            }`}
          >
            Computer
          </button>
          <button
            type="button"
            onClick={() => { setRibbonTab('view'); setRibbonOpen(true); }}
            className={`px-3 py-1 border border-b-0 cursor-pointer ${
              ribbonTab === 'view' && ribbonOpen
                ? dark ? 'bg-[#2B2B2B] border-white/10 font-semibold' : 'bg-[#F5F6F7] border-[#DADBDC] font-semibold'
                : 'border-transparent hover:bg-current/5'
            }`}
          >
            View
          </button>
        </div>
        <button type="button" onClick={() => setRibbonOpen((v) => !v)} className="px-2 py-0.5 opacity-70 hover:opacity-100 cursor-pointer">
          {ribbonOpen ? '⌃' : '⌄'}
        </button>
      </div>

      {ribbonOpen && (
        <div className={`flex items-center gap-3 px-3 py-1.5 border-b text-[11px] overflow-x-auto ${dark ? 'bg-[#2B2B2B] border-white/10' : 'bg-[#F5F6F7] border-[#DADBDC]'}`}>
          {ribbonTab === 'computer' ? (
            <>
              <button
                type="button"
                onClick={() => ctrl.openDriveProperties?.({ letter: ctrl.selectedId === VFS_IDS.rootD ? 'D' : 'C', label: ctrl.selectedId === VFS_IDS.rootD ? spec?.opticalLabel || 'WIN10_ISO (D:)' : 'Windows (C:)' })}
                className="px-2.5 py-1 hover:bg-[#0078D4]/20 cursor-pointer font-medium"
              >
                Properties
              </button>
              <button type="button" onClick={ctrl.createNewFolder} className="px-2.5 py-1 hover:bg-[#0078D4]/20 cursor-pointer">New folder</button>
              <button type="button" onClick={ctrl.createNewTextFile} className="px-2.5 py-1 hover:bg-[#0078D4]/20 cursor-pointer">New text file</button>
              <button type="button" onClick={ctrl.openControlPanel} className="px-2.5 py-1 hover:bg-[#0078D4]/20 cursor-pointer">Open Settings</button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1 border-r border-current/15 pr-3">
                {(['icons', 'list', 'details'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => ctrl.setViewMode(m)}
                    className={`px-2 py-0.5 border cursor-pointer capitalize ${
                      ctrl.viewMode === m ? 'bg-[#0078D4]/25 border-[#0078D4] font-semibold' : 'border-transparent hover:bg-current/10'
                    }`}
                  >
                    {m === 'icons' ? 'Large icons' : m}
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                <input type="checkbox" checked={Boolean(ctrl.showFileExtensions)} onChange={() => ctrl.toggleFileExtensions?.()} />
                <span>File name extensions</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                <input type="checkbox" checked={Boolean(ctrl.showHiddenFiles)} onChange={() => ctrl.toggleHiddenFiles?.()} />
                <span>Hidden items</span>
              </label>
            </>
          )}
        </div>
      )}

      <div className={`flex items-center gap-2 px-2.5 py-1.5 border-b ${dark ? 'border-white/10 bg-[#191919]' : 'border-[#E5E5E5] bg-white'}`}>
        <button type="button" disabled={!ctrl.canBack} onClick={ctrl.goBack} aria-label="Back" className="p-1 hover:bg-current/10 disabled:opacity-35 cursor-pointer flex items-center justify-center"><NavBackSvg /></button>
        <button type="button" disabled={!ctrl.canForward} onClick={ctrl.goForward} aria-label="Forward" className="p-1 hover:bg-current/10 disabled:opacity-35 cursor-pointer flex items-center justify-center"><NavForwardSvg /></button>
        <button type="button" disabled={!ctrl.canUp} onClick={ctrl.goUp} aria-label="Up" className="p-1 hover:bg-current/10 disabled:opacity-35 cursor-pointer flex items-center justify-center"><NavUpSvg /></button>
        <BreadcrumbBar ctrl={ctrl} era="10" dark={dark} rounded={false} displayName={win10Profile.displayName} />
        <input value={ctrl.searchQuery} onChange={(e) => ctrl.setSearchQuery(e.target.value)} placeholder="Search This PC" className={`w-36 px-2 py-0.5 border text-[11px] outline-none select-text ${dark ? 'border-white/20 bg-[#202020]' : 'border-[#CCCCCC] bg-white'}`} />
      </div>

      <AdaptiveDrawerLayout
        era="10"
        drawerTitle="Quick access"
        isDark={dark}
        sidebarWidthClass="w-52"
        sidebar={
          <div className={`w-full sm:w-48 shrink-0 border-r p-2 space-y-1.5 text-[11px] overflow-y-auto ${dark ? 'border-white/10 bg-[#191919]' : 'border-[#E5E5E5] bg-white'}`}>
            <div className="font-semibold opacity-75 px-1">Quick access</div>
            {[
              { label: 'Desktop', id: VFS_IDS.desktop },
              { label: 'Downloads', id: VFS_IDS.documents },
              { label: 'Documents', id: VFS_IDS.documents },
              { label: 'Pictures', id: VFS_IDS.pictures },
            ].map((q) => (
              <button key={q.label} type="button" onClick={() => ctrl.navigateTo(q.id)} className="w-full flex items-center justify-between pl-4 pr-2 py-1 hover:bg-[#0078D4]/15 cursor-pointer text-left">
                <span>{q.label}</span>
                <PushpinSvg />
              </button>
            ))}
            <div className="pt-1 border-t border-current/10">
              <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.computer)} className={`flex items-center gap-1.5 w-full text-left px-1.5 py-1 font-semibold cursor-pointer ${isRoot ? 'bg-[#0078D4]/20' : 'hover:bg-[#0078D4]/15'}`}>
                <TinyPcIcon />
                <span>This PC</span>
              </button>
              <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.rootC)} className="flex items-center gap-1.5 w-full text-left pl-3 py-0.5 hover:bg-[#0078D4]/15 cursor-pointer">
                <DriveCNavSvg />
                <span className="truncate">Windows (C:)</span>
              </button>
              <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.rootD)} className="flex items-center gap-1.5 w-full text-left pl-3 py-0.5 hover:bg-[#0078D4]/15 cursor-pointer">
                <DriveDNavSvg />
                <span className="truncate">{spec?.opticalLabel || 'WIN10_ISO (D:)'}</span>
              </button>
              {spec?.hasUsbE && (
                <button
                  type="button"
                  onClick={() => {
                    if (ctrl.nodes[VFS_ROOT_E_ID]) ctrl.navigateTo(VFS_ROOT_E_ID);
                    else ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel });
                  }}
                  onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'G')}
                  className="flex items-center gap-1.5 w-full text-left pl-3 py-0.5 hover:bg-[#0078D4]/15 cursor-pointer"
                >
                  <UsbNavSvg />
                  <span className="truncate">{spec.usbLabel || 'Museum USB (E:)'}</span>
                </button>
              )}
            </div>
          </div>
        }
      >
        <div className="flex-1 overflow-y-auto p-4 min-w-0" onClick={() => ctrl.setSelectedId(null)}>
          {isRoot ? (
            <div className="space-y-6">
              <div>
                <div className="font-semibold text-[#0078D4] mb-2">▾ Folders (6)</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {FOLDER_CARDS.map((f) => (
                    <button key={f.label} type="button" onDoubleClick={() => ctrl.navigateTo(f.target)} className="flex items-center gap-2.5 p-2 hover:bg-[#0078D4]/15 text-left cursor-pointer">
                      <EraSpecialFolderIcon era="10" folderKind={f.variant} populated size={34} />
                      <span>{f.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-semibold text-[#0078D4] mb-2">▾ Devices and drives ({driveCount})</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_IDS.rootC); }}
                    onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootC)}
                    onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'C')}
                    className={`flex items-center gap-3 p-2 cursor-pointer ${ctrl.selectedId === VFS_IDS.rootC ? 'bg-[#0078D4]/25' : 'hover:bg-[#0078D4]/15'}`}
                  >
                    <Win10DriveSVG hasWinBadge size={42} />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="truncate">Windows (C:)</div>
                      <AeroCapacityBar pct={spec?.cUsedPct ?? 32} flat />
                      <div className="text-[11px] opacity-65">{spec?.cSummaryLabel ?? '174 GB free of 256 GB'}</div>
                    </div>
                  </div>
                  {spec?.hasHardDiskD && (
                    <div
                      onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_PARTITION_D_ID); }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_D_ID)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'D')}
                      className={`flex items-center gap-3 p-2 cursor-pointer ${ctrl.selectedId === VFS_PARTITION_D_ID ? 'bg-[#0078D4]/25' : 'hover:bg-[#0078D4]/15'}`}
                    >
                      <Win10DriveSVG size={42} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="truncate">{spec.dDriveTitle}</div>
                        <AeroCapacityBar pct={spec.dUsedPct} flat />
                        <div className="text-[11px] opacity-65">{spec.dSummaryLabel}</div>
                      </div>
                    </div>
                  )}
                  {spec?.hasHardDiskE && (
                    <div
                      onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_PARTITION_E_ID); }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_E_ID)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'E')}
                      className={`flex items-center gap-3 p-2 cursor-pointer ${ctrl.selectedId === VFS_PARTITION_E_ID ? 'bg-[#0078D4]/25' : 'hover:bg-[#0078D4]/15'}`}
                    >
                      <Win10DriveSVG size={42} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="truncate">{spec.eDriveTitle}</div>
                        <AeroCapacityBar pct={spec.eUsedPct} flat />
                        <div className="text-[11px] opacity-65">{spec.eSummaryLabel}</div>
                      </div>
                    </div>
                  )}
                  <div
                    onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_IDS.rootD); }}
                    onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootD)}
                    onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'F')}
                    className={`flex items-center gap-3 p-2 cursor-pointer ${ctrl.selectedId === VFS_IDS.rootD ? 'bg-[#0078D4]/25' : 'hover:bg-[#0078D4]/15'}`}
                  >
                    <OpticalDriveSVG size={42} modern />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="truncate">{spec?.opticalLabel || 'WIN10_ISO (F:)'}</div>
                      <AeroCapacityBar pct={spec?.opticalUsedPct ?? 87} flat />
                      <div className="text-[11px] opacity-65">Optical · {spec?.opticalSizeLabel ?? '4.1 GB / 4.7 GB'}</div>
                    </div>
                  </div>
                  {spec?.hasUsbE && (
                    <div
                      onDoubleClick={() => ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel })}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'G')}
                      className="flex items-center gap-3 p-2 hover:bg-[#0078D4]/15 cursor-pointer"
                    >
                      <UsbDriveSVG size={40} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="truncate">{spec.usbLabel}</div>
                        <AeroCapacityBar pct={spec.usbUsedPct} flat />
                        <div className="text-[11px] opacity-65">Removable · {spec.usbSizeLabel}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            renderModernItems(ctrl, dark, false)
          )}
        </div>
      </AdaptiveDrawerLayout>

      <div className={`flex items-center justify-between px-3 py-1 border-t text-[11px] opacity-75 ${dark ? 'border-white/10' : 'border-[#E5E5E5]'}`}>
        <span>{isRoot ? `${6 + driveCount} items` : ctrl.statusText}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Details view"
            aria-label="Details view"
            onClick={() => ctrl.setViewMode('details')}
            className={`p-1 border cursor-pointer ${ctrl.viewMode === 'details' ? 'bg-[#0078D4]/25 border-[#0078D4]' : 'border-transparent hover:bg-current/10'}`}
          >
            <DetailsViewSvg />
          </button>
          <button
            type="button"
            title="Icons view"
            aria-label="Icons view"
            onClick={() => ctrl.setViewMode('icons')}
            className={`p-1 border cursor-pointer ${ctrl.viewMode === 'icons' ? 'bg-[#0078D4]/25 border-[#0078D4]' : 'border-transparent hover:bg-current/10'}`}
          >
            <IconsViewSvg />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 9. WINDOWS 11 — THIS PC (Real Multi-Tabs, Mica Dark Mode, Fluent View Dropdown)
 * ========================================================================== */
export const Win11Explorer: React.FC<{ ctrl: ExplorerController }> = ({ ctrl }) => {
  const win11Profile = useUserProfile();
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const dark = darkMode === 1 || Boolean(ctrl.darkMode);
  const [tabs, setTabs] = useState<Array<{ id: string; label: string; folderId: string }>>([
    { id: 't1', label: 'This PC', folderId: VFS_IDS.computer },
  ]);
  const [activeTabId, setActiveTabId] = useState('t1');
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [specialView, setSpecialView] = useState<'folder' | 'home' | 'gallery'>('folder');
  const [gallerySize, setGallerySize] = useState(140);

  const spec = ctrl.storageSpec;
  const isRoot = ctrl.currentId === VFS_IDS.computer;

  // Keep active tab synced with Explorer's current navigation path!
  useEffect(() => {
    const label =
      specialView === 'home'
        ? 'Home'
        : specialView === 'gallery'
          ? 'Gallery'
          : ctrl.currentId === VFS_IDS.computer
            ? 'This PC'
            : ctrl.currentId === VFS_IDS.rootC
              ? 'Windows (C:)'
              : ctrl.currentId === VFS_IDS.rootD
                ? spec?.opticalLabel || 'Museum Disc (D:)'
                : ctrl.nodes[ctrl.currentId]
                  ? getDisplayName(ctrl.nodes[ctrl.currentId], '11')
                  : 'Folder';
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTabId ? { ...t, label, folderId: ctrl.currentId } : t)),
    );
  }, [ctrl.currentId, activeTabId, ctrl.nodes, spec?.opticalLabel, specialView]);

  const galleryImages = Object.values(ctrl.nodes)
    .filter((n) => n.kind === 'file' && (n.parentId === VFS_IDS.pictures || isImageNode(n)))
    .sort((a, b) => (b.modifiedAt ?? 0) - (a.modifiedAt ?? 0));

  const recentFiles = Object.values(ctrl.nodes)
    .filter((n) => n.kind === 'file' && !n.props?.hiddenSystem)
    .sort((a, b) => (b.modifiedAt ?? 0) - (a.modifiedAt ?? 0))
    .slice(0, 10);

  const resolveImageSrc = (content?: string): string | null => {
    if (!content) return null;
    const trimmed = content.trim();
    if (trimmed.startsWith('data:image/')) return trimmed;
    if (trimmed.startsWith('<svg')) {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(trimmed)}`;
    }
    return null;
  };

  const addTab = () => {
    if (tabs.length >= 5) return;
    const nextId = `t-${Date.now()}`;
    setTabs((prev) => [...prev, { id: nextId, label: 'This PC', folderId: VFS_IDS.computer }]);
    setActiveTabId(nextId);
    setSpecialView('folder');
    ctrl.navigateTo(VFS_IDS.computer);
  };

  const closeTab = (id: string) => {
    if (tabs.length <= 1) return;
    const next = tabs.filter((t) => t.id !== id);
    setTabs(next);
    if (activeTabId === id) {
      setActiveTabId(next[0].id);
      ctrl.navigateTo(next[0].folderId);
    }
  };

  return (
    <div
      data-testid="explorer-win11"
      className={`flex-1 min-h-0 flex flex-col text-xs select-none overflow-hidden ${dark ? 'bg-[#1C1C20] text-slate-100' : 'bg-[#F9FAFB] text-slate-900'}`}
      style={{ fontFamily: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' }}
      onClick={() => setViewMenuOpen(false)}
      onContextMenu={(e) => ctrl.openContextMenu(e)}
    >
      {/* 1. Real Working Top Mica Tab Strip */}
      <div className={`h-[38px] px-2.5 flex items-end gap-1.5 border-b overflow-x-auto ${dark ? 'bg-[#202024] border-white/10' : 'bg-[#EFF4F9] border-black/8'}`}>
        {tabs.map((t) => {
          const active = t.id === activeTabId;
          return (
            <div
              key={t.id}
              data-testid={`win11-explorer-tab-${t.id}`}
              onClick={() => {
                setActiveTabId(t.id);
                setSpecialView('folder');
                ctrl.navigateTo(t.folderId);
              }}
              className={`h-[32px] px-3 rounded-t-lg flex items-center gap-2 min-w-[120px] max-w-[175px] cursor-pointer text-[11.5px] shrink-0 ${
                active
                  ? dark ? 'bg-[#2B2B30] text-white font-medium shadow' : 'bg-white text-slate-900 font-medium shadow-xs'
                  : 'opacity-70 hover:opacity-100 hover:bg-current/5'
              }`}
            >
              <TinyPcIcon />
              <span className="truncate flex-1">{t.label}</span>
              {tabs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(t.id);
                  }}
                  className="w-4 h-4 rounded hover:bg-current/15 flex items-center justify-center"
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
        {tabs.length < 5 && (
          <button type="button" data-testid="win11-explorer-add-tab" onClick={addTab} className="mb-1 w-7 h-7 rounded-md hover:bg-current/10 flex items-center justify-center text-sm cursor-pointer shrink-0" title="New tab">
            +
          </button>
        )}
      </div>

      {/* 2. Rounded Navigation, Clickable Breadcrumbs & Live Search Row */}
      <div className={`px-3 py-2 flex items-center gap-2 border-b shrink-0 ${dark ? 'bg-[#2B2B30] border-white/10' : 'bg-white border-black/8'}`}>
        <button type="button" disabled={!ctrl.canBack} onClick={ctrl.goBack} aria-label="Back" className="w-7 h-7 rounded-md hover:bg-current/10 disabled:opacity-35 cursor-pointer flex items-center justify-center"><NavBackSvg /></button>
        <button type="button" disabled={!ctrl.canForward} onClick={ctrl.goForward} aria-label="Forward" className="w-7 h-7 rounded-md hover:bg-current/10 disabled:opacity-35 cursor-pointer flex items-center justify-center"><NavForwardSvg /></button>
        <button type="button" disabled={!ctrl.canUp} onClick={ctrl.goUp} aria-label="Up" className="w-7 h-7 rounded-md hover:bg-current/10 disabled:opacity-35 cursor-pointer flex items-center justify-center"><NavUpSvg /></button>

        <BreadcrumbBar
          ctrl={ctrl}
          era="11"
          dark={dark}
          rounded
          displayName={win11Profile.displayName}
          specialView={specialView}
          onExitSpecial={() => setSpecialView('folder')}
        />

        <input value={ctrl.searchQuery} onChange={(e) => ctrl.setSearchQuery(e.target.value)} placeholder="Search This PC" className={`w-44 px-3 py-1 rounded-lg border text-[11.5px] outline-none select-text ${dark ? 'bg-[#1F1F24] border-white/10' : 'bg-[#F3F4F6] border-black/8'}`} />
      </div>

      {/* 3. Fluent 2 Command Bar (Zero Emojis + Native View Dropdown!) */}
      <div className={`px-3 py-1.5 flex items-center gap-1.5 border-b text-[11.5px] relative ${dark ? 'bg-[#25252A] border-white/10' : 'bg-[#F9FAFB] border-black/8'}`}>
        <button type="button" onClick={ctrl.createNewFolder} className="px-2.5 py-1 rounded-md hover:bg-current/10 font-medium cursor-pointer">
          + New
        </button>
        <div className="h-4 w-px bg-current/15 mx-1" />
        <button type="button" onClick={ctrl.startRenameSelected} disabled={!ctrl.selectedId} className="px-2 py-1 rounded-md hover:bg-current/10 disabled:opacity-35 cursor-pointer">Rename</button>
        <button type="button" onClick={ctrl.deleteSelected} disabled={!ctrl.selectedId || ctrl.isReadOnlyView} className="px-2 py-1 rounded-md hover:bg-current/10 disabled:opacity-35 cursor-pointer">Delete</button>
        <div className="h-4 w-px bg-current/15 mx-1" />
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            data-testid="win11-explorer-view-btn"
            onClick={() => setViewMenuOpen((v) => !v)}
            className="px-2.5 py-1 rounded-md hover:bg-current/10 cursor-pointer font-medium"
          >
            View ▾
          </button>
          {viewMenuOpen && (
            <div className={`absolute left-0 top-full mt-1 w-52 rounded-xl border shadow-2xl z-40 p-1.5 text-[11.5px] ${dark ? 'bg-[#2B2B30] border-white/15 text-white' : 'bg-white border-black/12 text-slate-900'}`}>
              {(['icons', 'list', 'details'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { ctrl.setViewMode(m); setViewMenuOpen(false); }}
                  className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-sky-500/20 cursor-pointer capitalize"
                >
                  {ctrl.viewMode === m ? '* ' : '  '}
                  {m === 'icons' ? 'Large icons' : m}
                </button>
              ))}
              <div className="my-1 border-t border-current/10" />
              <div className="px-3 py-0.5 text-[10px] font-bold opacity-60 uppercase">Show</div>
              <button
                type="button"
                onClick={() => { ctrl.toggleFileExtensions?.(); setViewMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-sky-500/20 cursor-pointer"
              >
                {ctrl.showFileExtensions ? '[x] ' : '[ ] '}File name extensions
              </button>
              <button
                type="button"
                onClick={() => { ctrl.toggleHiddenFiles?.(); setViewMenuOpen(false); }}
                className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-sky-500/20 cursor-pointer"
              >
                {ctrl.showHiddenFiles ? '[x] ' : '[ ] '}Hidden items
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => ctrl.openDriveProperties?.({ letter: ctrl.selectedId === VFS_IDS.rootD ? 'D' : 'C', label: ctrl.selectedId === VFS_IDS.rootD ? spec?.opticalLabel || 'Museum Disc (D:)' : 'Windows (C:)' })}
          className="px-2.5 py-1 rounded-md hover:bg-current/10 cursor-pointer ml-auto font-medium"
        >
          Properties
        </button>
      </div>

      <AdaptiveDrawerLayout
        era="11"
        drawerTitle="Quick access"
        isDark={dark}
        sidebarWidthClass="w-[210px]"
        sidebar={
          <div className={`w-full sm:w-[200px] shrink-0 border-r p-2 space-y-1 text-[11.5px] overflow-y-auto ${dark ? 'bg-[#202024] border-white/10' : 'bg-[#F3F6FA] border-black/8'}`}>
            <button
              type="button"
              data-testid="win11-nav-home"
              onClick={() => setSpecialView('home')}
              className={`relative w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left cursor-pointer ${
                specialView === 'home' ? 'bg-current/10 font-semibold' : 'hover:bg-current/8'
              }`}
            >
              {specialView === 'home' && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#0067C0]" />}
              <HomeHouseSvg />
              <span>Home</span>
            </button>
            <button
              type="button"
              data-testid="win11-nav-gallery"
              onClick={() => setSpecialView('gallery')}
              className={`relative w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left cursor-pointer ${
                specialView === 'gallery' ? 'bg-current/10 font-semibold' : 'hover:bg-current/8'
              }`}
            >
              {specialView === 'gallery' && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#0067C0]" />}
              <GalleryPhotoSvg />
              <span>Gallery</span>
            </button>
            <div className="my-1.5 border-t border-current/10" />
            {FOLDER_CARDS.map((f) => (
              <button
                key={f.label}
                type="button"
                onClick={() => {
                  setSpecialView('folder');
                  ctrl.navigateTo(f.target);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1 rounded-md hover:bg-current/8 text-left cursor-pointer"
              >
                <EraSpecialFolderIcon era="11" folderKind={f.variant} populated size={18} />
                <span>{f.label}</span>
              </button>
            ))}
            <div className="my-1.5 border-t border-current/10" />
            <button
              type="button"
              onClick={() => {
                setSpecialView('folder');
                ctrl.navigateTo(VFS_IDS.computer);
              }}
              className={`relative w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left cursor-pointer ${
                specialView === 'folder' && isRoot ? 'bg-current/10 font-semibold' : 'hover:bg-current/8'
              }`}
            >
              {specialView === 'folder' && isRoot && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#0067C0]" />}
              <TinyPcIcon />
              <span>This PC</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSpecialView('folder');
                ctrl.navigateTo(VFS_IDS.rootC);
              }}
              className="w-full flex items-center gap-2 pl-4 pr-2 py-1 rounded-md hover:bg-current/8 text-left cursor-pointer"
            >
              <DriveCNavSvg />
              <span className="truncate">Windows (C:)</span>
            </button>
            {spec?.hasHardDiskD && (
              <button
                type="button"
                onClick={() => {
                  setSpecialView('folder');
                  ctrl.navigateTo(VFS_PARTITION_D_ID);
                }}
                className="w-full flex items-center gap-2 pl-4 pr-2 py-1 rounded-md hover:bg-current/8 text-left cursor-pointer"
              >
                <DriveCNavSvg />
                <span className="truncate">{spec.dDriveTitle}</span>
              </button>
            )}
            {spec?.hasHardDiskE && (
              <button
                type="button"
                onClick={() => {
                  setSpecialView('folder');
                  ctrl.navigateTo(VFS_PARTITION_E_ID);
                }}
                className="w-full flex items-center gap-2 pl-4 pr-2 py-1 rounded-md hover:bg-current/8 text-left cursor-pointer"
              >
                <DriveCNavSvg />
                <span className="truncate">{spec.eDriveTitle}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSpecialView('folder');
                ctrl.navigateTo(VFS_IDS.rootD);
              }}
              className="w-full flex items-center gap-2 pl-4 pr-2 py-1 rounded-md hover:bg-current/8 text-left cursor-pointer"
            >
              <DriveDNavSvg />
              <span className="truncate">{spec?.opticalLabel || 'Museum Disc (F:)'}</span>
            </button>
            {spec?.hasUsbE && (
              <button
                type="button"
                onClick={() => {
                  setSpecialView('folder');
                  if (ctrl.nodes[VFS_ROOT_E_ID]) ctrl.navigateTo(VFS_ROOT_E_ID);
                  else ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel });
                }}
                onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'G')}
                className="w-full flex items-center gap-2 pl-4 pr-2 py-1 rounded-md hover:bg-current/8 text-left cursor-pointer"
              >
                <UsbNavSvg />
                <span className="truncate">{spec.usbLabel || 'Museum USB (G:)'}</span>
              </button>
            )}
          </div>
        }
      >
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 min-w-0" onClick={() => ctrl.setSelectedId(null)}>
          {specialView === 'home' ? (
            <div data-testid="win11-explorer-home" className="space-y-6">
              <div>
                <div className="font-semibold text-[13px] mb-3">Quick access</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {FOLDER_CARDS.map((f) => (
                    <button
                      key={f.label}
                      type="button"
                      onClick={() => {
                        setSpecialView('folder');
                        ctrl.navigateTo(f.target);
                      }}
                      className={`flex items-center gap-3 p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                        dark ? 'border-white/8 bg-white/[0.04] hover:bg-white/10' : 'border-black/8 bg-white hover:bg-slate-100'
                      }`}
                    >
                      <EraSpecialFolderIcon era="11" folderKind={f.variant} populated size={30} />
                      <div className="min-w-0">
                        <div className="font-medium truncate">{f.label}</div>
                        <div className="text-[10px] opacity-60">Stored locally</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="font-semibold text-[13px] mb-2.5">Recent</div>
                {recentFiles.length === 0 ? (
                  <div className="text-xs opacity-60 p-4 border border-dashed border-current/20 rounded-lg">
                    No recent files yet. Create or save a file in Notepad, Paint, or Snipping Tool.
                  </div>
                ) : (
                  <div className={`rounded-xl border divide-y overflow-hidden ${dark ? 'border-white/10 divide-white/8 bg-white/[0.03]' : 'border-black/8 divide-black/6 bg-white'}`}>
                    {recentFiles.map((file) => {
                      const parent = file.parentId ? ctrl.nodes[file.parentId] : undefined;
                      return (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => ctrl.handleItemOpen(file)}
                          className="w-full px-3 py-2 flex items-center gap-3 hover:bg-[#0067C0]/12 text-left cursor-pointer"
                        >
                          <EraFileIcon era="11" node={file} size={20} />
                          <div className="min-w-0 flex-1">
                            <div className="font-medium truncate">{getDisplayName(file, '11')}</div>
                            <div className="text-[10px] opacity-60 truncate">
                              {parent ? getDisplayName(parent, '11') : 'Local Disk (C:)'}
                            </div>
                          </div>
                          <span className="text-[10px] opacity-55 shrink-0">
                            {new Date(file.modifiedAt ?? Date.now()).toLocaleDateString()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : specialView === 'gallery' ? (
            <div data-testid="win11-explorer-gallery" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-current/10">
                <div>
                  <div className="text-sm font-semibold">Gallery</div>
                  <div className="text-[11px] opacity-65">
                    {galleryImages.length} {galleryImages.length === 1 ? 'photo' : 'photos'} · C:\Pictures &amp; Shared VFS
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[11px]">
                  <span className="opacity-70">Size</span>
                  <input
                    type="range"
                    data-testid="win11-gallery-size-slider"
                    min={96}
                    max={200}
                    step={8}
                    value={gallerySize}
                    onChange={(e) => setGallerySize(Number(e.target.value))}
                    className="w-28 accent-[#0067C0] cursor-pointer"
                  />
                </label>
              </div>
              {galleryImages.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-current/20 opacity-70 space-y-1">
                  <div className="font-semibold">No photos found yet</div>
                  <div className="text-[11px]">Save artwork in MS Paint or take a screenshot with Snipping Tool to fill your chronological wall.</div>
                </div>
              ) : (
                <div
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: `repeat(auto-fill, minmax(${gallerySize}px, 1fr))`,
                  }}
                >
                  {galleryImages.map((img) => {
                    const src = resolveImageSrc(img.content);
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => ctrl.handleItemOpen(img)}
                        className={`group rounded-xl overflow-hidden border text-left cursor-pointer transition-all hover:border-[#0067C0] hover:shadow-md ${
                          dark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-black/10'
                        }`}
                      >
                        <div
                          className="w-full flex items-center justify-center overflow-hidden bg-slate-900/10"
                          style={{ height: Math.round(gallerySize * 0.72) }}
                        >
                          {src ? (
                            <img
                              src={src}
                              alt={getDisplayName(img, '11')}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <EraFileIcon era="11" node={img} size={42} />
                          )}
                        </div>
                        <div className="px-2.5 py-1.5">
                          <div className="text-[11px] font-medium truncate">{getDisplayName(img, '11')}</div>
                          <div className="text-[9.5px] opacity-55">
                            {new Date(img.modifiedAt ?? Date.now()).toLocaleDateString()}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : isRoot ? (
            <div className="space-y-6">
              <div>
                <div className="font-semibold mb-3">Devices and drives</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_IDS.rootC); }}
                    onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootC)}
                    onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'C')}
                    className={`flex items-center gap-3.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                      ctrl.selectedId === VFS_IDS.rootC
                        ? 'bg-[#0067C0]/15 border-[#0067C0]/60'
                        : dark ? 'border-white/8 hover:bg-white/8' : 'border-black/8 bg-white hover:bg-slate-100'
                    }`}
                  >
                    <Win11DriveSVG hasWinBadge size={46} />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="font-medium truncate">Windows (C:)</div>
                      <AeroCapacityBar pct={spec?.cUsedPct ?? 28} flat rounded />
                      <div className="text-[11px] opacity-65">{spec?.cSummaryLabel ?? '368 GB free of 512 GB'}</div>
                    </div>
                  </div>
                  {spec?.hasHardDiskD && (
                    <div
                      onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_PARTITION_D_ID); }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_D_ID)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'D')}
                      className={`flex items-center gap-3.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                        ctrl.selectedId === VFS_PARTITION_D_ID
                          ? 'bg-[#0067C0]/15 border-[#0067C0]/60'
                          : dark ? 'border-white/8 hover:bg-white/8' : 'border-black/8 bg-white hover:bg-slate-100'
                      }`}
                    >
                      <Win11DriveSVG size={46} />
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="font-medium truncate">{spec.dDriveTitle}</div>
                        <AeroCapacityBar pct={spec.dUsedPct} flat rounded />
                        <div className="text-[11px] opacity-65">{spec.dSummaryLabel}</div>
                      </div>
                    </div>
                  )}
                  {spec?.hasHardDiskE && (
                    <div
                      onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_PARTITION_E_ID); }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_E_ID)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'E')}
                      className={`flex items-center gap-3.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                        ctrl.selectedId === VFS_PARTITION_E_ID
                          ? 'bg-[#0067C0]/15 border-[#0067C0]/60'
                          : dark ? 'border-white/8 hover:bg-white/8' : 'border-black/8 bg-white hover:bg-slate-100'
                      }`}
                    >
                      <Win11DriveSVG size={46} />
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="font-medium truncate">{spec.eDriveTitle}</div>
                        <AeroCapacityBar pct={spec.eUsedPct} flat rounded />
                        <div className="text-[11px] opacity-65">{spec.eSummaryLabel}</div>
                      </div>
                    </div>
                  )}
                  <div
                    onClick={(e) => { e.stopPropagation(); ctrl.setSelectedId(VFS_IDS.rootD); }}
                    onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootD)}
                    onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'F')}
                    className={`flex items-center gap-3.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                      ctrl.selectedId === VFS_IDS.rootD
                        ? 'bg-[#0067C0]/15 border-[#0067C0]/60'
                        : dark ? 'border-white/8 hover:bg-white/8' : 'border-black/8 bg-white hover:bg-slate-100'
                    }`}
                  >
                    <OpticalDriveSVG size={46} modern />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="font-medium truncate">{spec?.opticalLabel || 'Museum Disc (F:)'}</div>
                      <AeroCapacityBar pct={spec?.opticalUsedPct ?? 94} flat rounded />
                      <div className="text-[11px] opacity-65">Virtual ISO · {spec?.opticalSizeLabel ?? '4.4 GB / 4.7 GB'}</div>
                    </div>
                  </div>
                  {spec?.hasUsbE && (
                    <div
                      onDoubleClick={() => ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel })}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'G')}
                      className={`flex items-center gap-3.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                        dark ? 'border-white/8 hover:bg-white/8' : 'border-black/8 bg-white hover:bg-slate-100'
                      }`}
                    >
                      <UsbDriveSVG size={44} />
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="font-medium truncate">{spec.usbLabel}</div>
                        <AeroCapacityBar pct={spec.usbUsedPct} flat rounded />
                        <div className="text-[11px] opacity-65">Removable · {spec.usbSizeLabel}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            renderModernItems(ctrl, dark, true)
          )}
        </div>
      </AdaptiveDrawerLayout>

      <div className={`shrink-0 min-h-[26px] px-4 py-1 border-t flex items-center justify-between text-[11px] opacity-80 ${dark ? 'border-white/10 bg-[#202024]' : 'border-black/8 bg-[#EFF4F9]'}`}>
        <span>{isRoot ? `${1 + (spec?.hasHardDiskD ? 1 : 0) + (spec?.hasHardDiskE ? 1 : 0) + (spec?.hasOpticalD ? 1 : 0) + (spec?.hasUsbE ? 1 : 0)} drives` : ctrl.statusText}</span>
        <span className="opacity-65 hidden sm:inline">{win11Profile.displayName}</span>
      </div>
    </div>
  );
};
