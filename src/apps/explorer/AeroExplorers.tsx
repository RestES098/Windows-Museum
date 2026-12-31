/**
 * Phase 5A-F4: Authentic Aero Explorers (Windows Vista & Windows 7)
 * Zero Unicode emojis — native Organize/Views dropdowns synced to SystemSettingsStore,
 * unified storageSpec capacities, Optical D: & USB E: strictly under Removable Storage!
 */
import React, { useState } from 'react';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import {
  detectSpecialFolderKind,
  EraFileIcon,
  EraSpecialFolderIcon,
} from '../../components/EraFileIcons';
import { useRealismStore } from '../../components/realismStore';
import { getDisplayName, getNodeSizeBytes, VFS_IDS } from '../../kernel/vfs';
import { formatBytes, VFS_PARTITION_D_ID, VFS_PARTITION_E_ID } from '../../system/vfsStore';
import {
  AeroCapacityBar,
  AeroDriveSVG,
  OpticalDriveSVG,
  UsbDriveSVG,
  Win10FolderSVG,
} from './explorerArt';
import { makeExplorerLongPressProps, renderSmartFilename, type ExplorerController } from './types';

function renderAeroFolderItems(ctrl: ExplorerController) {
  if (ctrl.items.length === 0) {
    return <div className="p-6 text-xs text-slate-500">This folder is empty.</div>;
  }
  return (
    <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 content-start">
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
            className={`flex flex-col items-center p-2 rounded border cursor-pointer transition-colors group ${
              cutGhosted || isHidden ? 'opacity-55' : ''
            } ${
              selected
                ? 'bg-sky-500/20 border-sky-500/70 shadow-inner'
                : 'border-transparent hover:bg-sky-500/10 hover:border-sky-300/60'
            }`}
          >
            {item.id === VFS_IDS.rootD ? (
              <OpticalDriveSVG size={42} modern />
            ) : item.kind === 'drive' ? (
              <AeroDriveSVG hasWinBadge={ctrl.era === '7' && item.id === VFS_IDS.rootC} size={42} />
            ) : item.kind === 'folder' ? (
              <EraSpecialFolderIcon
                era={ctrl.era}
                folderKind={detectSpecialFolderKind(item)}
                populated={Object.values(ctrl.nodes).some((n) => n.parentId === item.id)}
                size={40}
              />
            ) : (
              <EraFileIcon era={ctrl.era} node={item} size={38} />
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
                className="w-full mt-1 px-1 text-[11px] bg-white text-black border border-sky-500 outline-none"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className={`mt-1 text-[11px] text-center text-slate-800 leading-snug break-normal line-clamp-2 w-full ${ctrl.singleClickOpen ? 'group-hover:underline' : ''}`}>
                {renderSmartFilename(label)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

const TinyPcSvg: React.FC = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="shrink-0">
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M8 21h8M12 17v4" />
  </svg>
);

const OrganizeDropdown: React.FC<{ ctrl: ExplorerController; onClose: () => void }> = ({ ctrl, onClose }) => (
  <div
    onClick={(e) => e.stopPropagation()}
    className="absolute left-0 top-full mt-1 w-56 bg-[#F4F8FD] text-slate-900 border border-[#7DA2CE] rounded shadow-xl z-40 py-1 text-[11px]"
  >
    <button
      type="button"
      onClick={() => {
        ctrl.createNewFolder();
        onClose();
      }}
      className="w-full text-left px-3 py-1.5 hover:bg-sky-200/70 cursor-pointer"
    >
      New folder
    </button>
    <button
      type="button"
      onClick={() => {
        ctrl.openDriveProperties?.({ letter: 'C', label: 'Local Disk (C:)' });
        onClose();
      }}
      className="w-full text-left px-3 py-1.5 hover:bg-sky-200/70 cursor-pointer"
    >
      Drive C: Properties...
    </button>
    <div className="my-1 border-t border-slate-300" />
    <div className="px-3 py-0.5 text-[10px] font-bold text-slate-500 uppercase">Folder Options</div>
    <button
      type="button"
      onClick={() => {
        ctrl.toggleHiddenFiles?.();
        onClose();
      }}
      className="w-full text-left px-3 py-1.5 hover:bg-sky-200/70 cursor-pointer"
    >
      {ctrl.showHiddenFiles ? '[x] ' : '[ ] '}Show hidden files
    </button>
    <button
      type="button"
      onClick={() => {
        ctrl.toggleFileExtensions?.();
        onClose();
      }}
      className="w-full text-left px-3 py-1.5 hover:bg-sky-200/70 cursor-pointer"
    >
      {ctrl.showFileExtensions ? '[x] ' : '[ ] '}Show file extensions
    </button>
  </div>
);

const ViewsDropdown: React.FC<{ ctrl: ExplorerController; onClose: () => void }> = ({ ctrl, onClose }) => (
  <div
    onClick={(e) => e.stopPropagation()}
    className="absolute right-0 top-full mt-1 w-40 bg-[#F4F8FD] text-slate-900 border border-[#7DA2CE] rounded shadow-xl z-40 py-1 text-[11px]"
  >
    {(['icons', 'list', 'details'] as const).map((m) => (
      <button
        key={m}
        type="button"
        onClick={() => {
          ctrl.setViewMode(m);
          onClose();
        }}
        className="w-full text-left px-3 py-1.5 hover:bg-sky-200/70 cursor-pointer capitalize"
      >
        {ctrl.viewMode === m ? '* ' : '  '}
        {m === 'icons' ? 'Large icons' : m}
      </button>
    ))}
  </div>
);

/* ============================================================================
 * 5. WINDOWS VISTA — COMPUTER
 * ========================================================================== */
export const VistaExplorer: React.FC<{ ctrl: ExplorerController }> = ({ ctrl }) => {
  const [foldersOpen, setFoldersOpen] = useState(true);
  const [hddsOpen, setHddsOpen] = useState(true);
  const [remOpen, setRemOpen] = useState(true);
  const [orgOpen, setOrgOpen] = useState(false);
  const [viewsOpen, setViewsOpen] = useState(false);
  const [usbSelected, setUsbSelected] = useState(false);

  const spec = ctrl.storageSpec;
  const isRoot = ctrl.currentId === VFS_IDS.computer;
  const selectedNode = ctrl.selectedId ? ctrl.nodes[ctrl.selectedId] : null;
  const currentFolder = ctrl.nodes[ctrl.currentId] ?? null;
  const remCount = (spec?.hasOpticalD ? 1 : 0) + (spec?.hasUsbE ? 1 : 0);
  const hddCount = 1 + (spec?.hasHardDiskD ? 1 : 0) + (spec?.hasHardDiskE ? 1 : 0);

  return (
    <div
      data-testid="explorer-vista"
      className="flex-1 flex flex-col bg-white text-slate-900 text-xs select-none"
      style={{ fontFamily: '"Segoe UI", system-ui, sans-serif' }}
      onClick={() => {
        setOrgOpen(false);
        setViewsOpen(false);
      }}
      onContextMenu={(e) => ctrl.openContextMenu(e)}
    >
      {/* Top Smoky Translucent Aero Glass Bar */}
      <div className="px-2.5 py-1.5 flex items-center gap-2 border-b border-black/30" style={{ background: 'rgba(18, 34, 48, 0.84)', backdropFilter: 'blur(14px)' }}>
        <div className="flex items-center -space-x-1">
          <button type="button" disabled={!ctrl.canBack} onClick={ctrl.goBack} className="w-7 h-7 rounded-full bg-gradient-to-b from-[#5EA6F5] to-[#124A9E] border border-white/75 text-white font-bold shadow cursor-pointer disabled:opacity-40">
            ←
          </button>
          <button type="button" disabled={!ctrl.canForward} onClick={ctrl.goForward} className="w-6 h-6 rounded-full bg-gradient-to-b from-[#5EA6F5] to-[#124A9E] border border-white/75 text-white text-[11px] font-bold shadow cursor-pointer disabled:opacity-40">
            →
          </button>
        </div>

        <form onSubmit={ctrl.handleAddressSubmit} className="flex-1 flex items-center bg-white/90 border border-white/60 rounded px-2 py-0.5 shadow-inner gap-1.5">
          <TinyPcSvg />
          <input value={ctrl.addressDraft} onChange={(e) => ctrl.setAddressDraft(e.target.value)} className="flex-1 bg-transparent text-slate-900 outline-none text-[11px] select-text" />
          <button type="button" onClick={() => ctrl.navigateTo(ctrl.currentId)} aria-label="Refresh" className="text-slate-600 hover:text-black cursor-pointer flex items-center justify-center">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 8a5 5 0 1 1-1.46-3.54L13 6" />
              <path d="M13 2.5V6H9.5" />
            </svg>
          </button>
        </form>

        <input value={ctrl.searchQuery} onChange={(e) => ctrl.setSearchQuery(e.target.value)} placeholder="Search Computer" className="w-36 px-2.5 py-0.5 rounded-full bg-white/90 border border-white/60 text-[11px] outline-none select-text" />
      </div>

      {/* Signature Vista Glossy Teal-Emerald Command Bar (32px) */}
      <div className="h-8 px-3 flex items-center gap-3 text-white text-[11px] border-b border-[#062225] relative" style={{ background: 'linear-gradient(180deg, #256468 0%, #0F4043 49%, #0A3134 50%, #1F5E62 100%)' }}>
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => { setViewsOpen(false); setOrgOpen((v) => !v); }} className="hover:bg-white/15 px-2 py-0.5 rounded cursor-pointer">
            Organize ▾
          </button>
          {orgOpen && <OrganizeDropdown ctrl={ctrl} onClose={() => setOrgOpen(false)} />}
        </div>
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => { setOrgOpen(false); setViewsOpen((v) => !v); }} className="hover:bg-white/15 px-2 py-0.5 rounded cursor-pointer">
            Views ▾
          </button>
          {viewsOpen && <ViewsDropdown ctrl={ctrl} onClose={() => setViewsOpen(false)} />}
        </div>
        <button type="button" onClick={ctrl.openSystemProperties} className="hover:bg-white/15 px-2 py-0.5 rounded cursor-pointer">
          System properties
        </button>
        <button type="button" onClick={ctrl.openProgramsFeatures} className="hover:bg-white/15 px-2 py-0.5 rounded cursor-pointer hidden sm:inline">
          Uninstall or change a program
        </button>
        <button type="button" onClick={ctrl.openControlPanel} className="hover:bg-white/15 px-2 py-0.5 rounded cursor-pointer">
          Control Panel
        </button>
      </div>

      {/* Body Split */}
      <AdaptiveDrawerLayout
        era="vista"
        drawerTitle="Links & Folders"
        sidebarWidthClass="w-[185px]"
        className="flex-1 min-h-0"
        sidebar={
          <div className="w-[185px] shrink-0 bg-[#EEF3FA] border-r border-[#D6E2F0] flex flex-col justify-between p-2.5 text-[11px] h-full overflow-y-auto">
          <div className="space-y-1">
            <div className="font-semibold text-[#1E395B] px-1.5 pb-1">Favorite Links</div>
            {[
              { label: 'Documents', id: VFS_IDS.documents },
              { label: 'Pictures', id: VFS_IDS.pictures },
              { label: 'Desktop', id: VFS_IDS.desktop },
              { label: 'Recycle Bin', id: VFS_IDS.recycle },
            ].map((lnk) => (
              <button
                key={lnk.label}
                type="button"
                onClick={() => ctrl.navigateTo(lnk.id)}
                className={`w-full text-left px-2 py-1 rounded cursor-pointer flex items-center gap-1.5 ${
                  ctrl.currentId === lnk.id ? 'bg-sky-200/75 font-semibold' : 'hover:bg-sky-100'
                }`}
              >
                <Win10FolderSVG variant="documents" size={14} />
                <span>{lnk.label}</span>
              </button>
            ))}
          </div>

          <div className="border-t border-[#CBD5E1] pt-2">
            <button type="button" onClick={() => setFoldersOpen((v) => !v)} className="w-full flex items-center justify-between font-semibold text-[#1E395B] px-1 cursor-pointer">
              <span>Folders</span>
              <span>{foldersOpen ? '⌄' : '⌃'}</span>
            </button>
            {foldersOpen && (
              <div className="mt-1 space-y-0.5 pl-1">
                <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.computer)} className="flex items-center gap-1.5 w-full text-left px-1.5 py-0.5 hover:bg-sky-100 rounded cursor-pointer font-semibold">
                  <TinyPcSvg />
                  <span>Computer</span>
                </button>
                <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.rootC)} className="block w-full text-left px-4 py-0.5 hover:bg-sky-100 rounded cursor-pointer">
                  Local Disk (C:)
                </button>
                <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.rootD)} className="block w-full text-left px-4 py-0.5 hover:bg-sky-100 rounded cursor-pointer">
                  {spec?.opticalLabel || 'VISTA_DVD (D:)'}
                </button>
              </div>
            )}
          </div>
        </div>
        }
      >

        <div
          className="flex-1 bg-white overflow-y-auto p-4"
          onClick={() => {
            ctrl.setSelectedId(null);
            setUsbSelected(false);
          }}
        >
          {isRoot ? (
            <div className="space-y-5">
              <div>
                <button type="button" onClick={() => setHddsOpen((v) => !v)} className="flex items-center gap-2 text-[#1E395B] font-semibold mb-2.5 cursor-pointer">
                  <span>{hddsOpen ? '▾' : '▸'} Hard Disk Drives ({hddCount})</span>
                  <span className="h-px w-48 bg-slate-200 inline-block" />
                </button>
                {hddsOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setUsbSelected(false);
                        ctrl.setSelectedId(VFS_IDS.rootC);
                      }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootC)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'C')}
                      className={`flex items-center gap-3 p-2 rounded border cursor-pointer ${
                        ctrl.selectedId === VFS_IDS.rootC ? 'bg-sky-100 border-sky-400' : 'border-transparent hover:bg-sky-50 hover:border-sky-200'
                      }`}
                    >
                      <AeroDriveSVG size={46} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="font-medium truncate">Local Disk (C:)</div>
                        <AeroCapacityBar pct={spec?.cUsedPct ?? 42} />
                        <div className="text-[11px] text-slate-500">{spec?.cSummaryLabel ?? '46.2 GB free of 80.0 GB'}</div>
                      </div>
                    </div>
                    {spec?.hasHardDiskD && (
                      <div
                        onClick={(e) => { e.stopPropagation(); setUsbSelected(false); ctrl.setSelectedId(VFS_PARTITION_D_ID); }}
                        onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_D_ID)}
                        onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'D')}
                        className={`flex items-center gap-3 p-2 rounded border cursor-pointer ${
                          ctrl.selectedId === VFS_PARTITION_D_ID ? 'bg-sky-100 border-sky-400' : 'border-transparent hover:bg-sky-50 hover:border-sky-200'
                        }`}
                      >
                        <AeroDriveSVG size={46} />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="font-medium truncate">{spec.dDriveTitle}</div>
                          <AeroCapacityBar pct={spec.dUsedPct} />
                          <div className="text-[11px] text-slate-500">{spec.dSummaryLabel}</div>
                        </div>
                      </div>
                    )}
                    {spec?.hasHardDiskE && (
                      <div
                        onClick={(e) => { e.stopPropagation(); setUsbSelected(false); ctrl.setSelectedId(VFS_PARTITION_E_ID); }}
                        onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_E_ID)}
                        onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'E')}
                        className={`flex items-center gap-3 p-2 rounded border cursor-pointer ${
                          ctrl.selectedId === VFS_PARTITION_E_ID ? 'bg-sky-100 border-sky-400' : 'border-transparent hover:bg-sky-50 hover:border-sky-200'
                        }`}
                      >
                        <AeroDriveSVG size={46} />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="font-medium truncate">{spec.eDriveTitle}</div>
                          <AeroCapacityBar pct={spec.eUsedPct} />
                          <div className="text-[11px] text-slate-500">{spec.eSummaryLabel}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <button type="button" onClick={() => setRemOpen((v) => !v)} className="flex items-center gap-2 text-[#1E395B] font-semibold mb-2.5 cursor-pointer">
                  <span>{remOpen ? '▾' : '▸'} Devices with Removable Storage ({remCount})</span>
                  <span className="h-px w-36 bg-slate-200 inline-block" />
                </button>
                {remOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setUsbSelected(false);
                        ctrl.setSelectedId(VFS_IDS.rootD);
                      }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootD)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'F')}
                      className={`flex items-center gap-3 p-2 rounded border cursor-pointer ${
                        ctrl.selectedId === VFS_IDS.rootD ? 'bg-sky-100 border-sky-400' : 'border-transparent hover:bg-sky-50'
                      }`}
                    >
                      <OpticalDriveSVG size={46} modern />
                      <div>
                        <div className="font-medium">{spec?.opticalLabel || 'VISTA_DVD (F:)'}</div>
                        <div className="text-[11px] text-slate-500">DVD-RW · {spec?.opticalSizeLabel ?? '3.2 GB / 4.7 GB'}</div>
                      </div>
                    </div>
                    {spec?.hasUsbE && (
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          ctrl.setSelectedId(null);
                          setUsbSelected(true);
                        }}
                        onDoubleClick={() => ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel })}
                        onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'G')}
                        className={`flex items-center gap-3 p-2 rounded border cursor-pointer ${
                          usbSelected ? 'bg-sky-100 border-sky-400' : 'border-transparent hover:bg-sky-50'
                        }`}
                      >
                        <UsbDriveSVG size={44} />
                        <div>
                          <div className="font-medium">{spec.usbLabel}</div>
                          <div className="text-[11px] text-slate-500">Removable · {spec.usbSizeLabel}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            renderAeroFolderItems(ctrl)
          )}
        </div>
      </AdaptiveDrawerLayout>

      {/* Signature Vista Bottom Dynamic Details Pane */}
      <div
        data-testid="vista-details-pane"
        className="h-[58px] px-4 flex items-center gap-4 border-t border-[#99C3D0] text-[11px]"
        style={{ background: 'linear-gradient(180deg, #DDF0F5 0%, #B7DCE8 100%)' }}
      >
        {usbSelected && spec?.hasUsbE ? (
          <UsbDriveSVG size={38} />
        ) : selectedNode?.id === VFS_IDS.rootD ? (
          <OpticalDriveSVG size={38} modern />
        ) : selectedNode?.kind === 'folder' ? (
          <EraSpecialFolderIcon era="vista" folderKind={detectSpecialFolderKind(selectedNode)} size={36} />
        ) : selectedNode?.kind === 'file' ? (
          <EraFileIcon era="vista" node={selectedNode} size={36} />
        ) : (
          <AeroDriveSVG size={38} />
        )}
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-slate-900 truncate">
            {usbSelected && spec?.hasUsbE
              ? spec.usbLabel
              : selectedNode?.id === VFS_IDS.rootD
                ? spec?.opticalLabel
                : selectedNode
                  ? getDisplayName(selectedNode, 'vista')
                  : !isRoot && currentFolder
                    ? getDisplayName(currentFolder, 'vista')
                    : 'Computer'}
          </div>
          <div className="text-slate-700 truncate">
            {usbSelected && spec?.hasUsbE
              ? `Removable Disk · ${spec.usbSizeLabel}`
              : selectedNode?.id === VFS_IDS.rootC
                ? `${spec?.fileSystem ?? 'NTFS'} · ${spec?.cSummaryLabel}`
                : selectedNode?.id === VFS_IDS.rootD
                  ? `DVD-RW · ${spec?.opticalSizeLabel ?? '3.2 GB / 4.7 GB'}`
                  : selectedNode?.kind === 'file'
                    ? `${selectedNode.fileType || 'File'} · Size: ${formatBytes(getNodeSizeBytes(ctrl.nodes, selectedNode.id))} · Modified: ${new Date(selectedNode.modifiedAt || Date.now()).toLocaleDateString()}`
                    : selectedNode?.kind === 'folder'
                      ? 'File Folder'
                      : !isRoot
                        ? `${ctrl.items.length} item(s)`
                        : 'Windows Vista Ultimate · System Folder'}
          </div>
        </div>
        {(usbSelected && spec?.hasUsbE) || selectedNode?.id === VFS_IDS.rootC ? (
          <div className="w-36 hidden sm:block">
            <AeroCapacityBar pct={usbSelected ? (spec?.usbUsedPct ?? 35) : (spec?.cUsedPct ?? 42)} />
          </div>
        ) : (
          <div className="hidden md:grid grid-cols-2 gap-x-6 text-slate-700 ml-auto">
            <span>Processor: Core 2 Duo 2.40 GHz</span>
            <span>Memory: 2.00 GB</span>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 6. WINDOWS 7 — COMPUTER
 * ========================================================================== */
export const Win7Explorer: React.FC<{ ctrl: ExplorerController }> = ({ ctrl }) => {
  const aeroGlassTint = useRealismStore((s) => s.aeroGlassTint);
  const [hddsOpen, setHddsOpen] = useState(true);
  const [remOpen, setRemOpen] = useState(true);
  const [orgOpen, setOrgOpen] = useState(false);
  const [viewsOpen, setViewsOpen] = useState(false);
  const [usbSelected, setUsbSelected] = useState(false);

  const spec = ctrl.storageSpec;
  const isRoot = ctrl.currentId === VFS_IDS.computer;
  const selectedNode = ctrl.selectedId ? ctrl.nodes[ctrl.selectedId] : null;
  const currentFolder = ctrl.nodes[ctrl.currentId] ?? null;
  const remCount = (spec?.hasOpticalD ? 1 : 0) + (spec?.hasUsbE ? 1 : 0);
  const hddCount = 1 + (spec?.hasHardDiskD ? 1 : 0) + (spec?.hasHardDiskE ? 1 : 0);

  return (
    <div
      data-testid="explorer-win7"
      className="flex-1 flex flex-col bg-white text-slate-900 text-xs select-none"
      style={{ fontFamily: '"Segoe UI", system-ui, sans-serif' }}
      onClick={() => {
        setOrgOpen(false);
        setViewsOpen(false);
      }}
      onContextMenu={(e) => ctrl.openContextMenu(e)}
    >
      <div className="px-2.5 py-1.5 flex items-center gap-2 border-b border-white/60" style={{ background: `linear-gradient(135deg, rgba(255,255,255,0.28) 0%, ${aeroGlassTint}AA 100%)`, backdropFilter: 'blur(14px)' }}>
        <div className="flex items-center gap-1">
          <button type="button" disabled={!ctrl.canBack} onClick={ctrl.goBack} className="w-7 h-7 rounded-full bg-gradient-to-b from-[#7CC5FF] to-[#1B75CE] border border-white/85 text-white font-bold shadow cursor-pointer disabled:opacity-40">
            ←
          </button>
          <button type="button" disabled={!ctrl.canForward} onClick={ctrl.goForward} className="w-7 h-7 rounded-full bg-gradient-to-b from-[#7CC5FF] to-[#1B75CE] border border-white/85 text-white font-bold shadow cursor-pointer disabled:opacity-40">
            →
          </button>
        </div>

        <form onSubmit={ctrl.handleAddressSubmit} className="flex-1 flex items-center bg-white/90 border border-white/80 rounded px-2 py-0.5 shadow-inner gap-1.5">
          <TinyPcSvg />
          <input value={ctrl.addressDraft} onChange={(e) => ctrl.setAddressDraft(e.target.value)} className="flex-1 bg-transparent text-slate-900 outline-none text-[11px] select-text" />
          <button type="button" onClick={() => ctrl.navigateTo(ctrl.currentId)} aria-label="Refresh" className="text-slate-600 hover:text-black cursor-pointer flex items-center justify-center">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 8a5 5 0 1 1-1.46-3.54L13 6" />
              <path d="M13 2.5V6H9.5" />
            </svg>
          </button>
        </form>

        <input value={ctrl.searchQuery} onChange={(e) => ctrl.setSearchQuery(e.target.value)} placeholder="Search Computer" className="w-40 px-2.5 py-0.5 rounded bg-white/90 border border-white/80 text-[11px] outline-none select-text" />
      </div>

      {/* Signature Windows 7 Ice-Blue Command Bar */}
      <div className="h-8 px-3 flex items-center justify-between text-[#1E395B] text-[11px] border-b border-[#C8D8EA] relative" style={{ background: 'linear-gradient(180deg, #F5F9FD 0%, #E3EEF9 49%, #D3E4F5 50%, #E1EEFA 100%)' }}>
        <div className="flex items-center gap-3">
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => { setViewsOpen(false); setOrgOpen((v) => !v); }} className="hover:bg-white/60 px-2 py-0.5 rounded cursor-pointer">
              Organize ▾
            </button>
            {orgOpen && <OrganizeDropdown ctrl={ctrl} onClose={() => setOrgOpen(false)} />}
          </div>
          <button type="button" onClick={ctrl.openSystemProperties} className="hover:bg-white/60 px-2 py-0.5 rounded cursor-pointer">
            System properties
          </button>
          <button type="button" onClick={ctrl.openProgramsFeatures} className="hover:bg-white/60 px-2 py-0.5 rounded cursor-pointer hidden sm:inline">
            Uninstall or change a program
          </button>
          <button type="button" onClick={ctrl.openControlPanel} className="hover:bg-white/60 px-2 py-0.5 rounded cursor-pointer">
            Control Panel
          </button>
        </div>
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => { setOrgOpen(false); setViewsOpen((v) => !v); }} className="px-2 py-0.5 rounded hover:bg-white/60 cursor-pointer">
            Views ▾
          </button>
          {viewsOpen && <ViewsDropdown ctrl={ctrl} onClose={() => setViewsOpen(false)} />}
        </div>
      </div>

      {/* Body Split */}
      <AdaptiveDrawerLayout
        era="7"
        drawerTitle="Navigation Pane"
        sidebarWidthClass="w-[190px]"
        className="flex-1 min-h-0"
        sidebar={
          <div className="w-[190px] shrink-0 bg-[#F1F5FB] border-r border-[#D6E2F0] p-2.5 space-y-3 overflow-y-auto text-[11px] h-full">
          <div>
            <div className="text-[#1E395B] font-semibold px-1 mb-0.5">Favorites</div>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.desktop)} className="block w-full text-left pl-4 py-0.5 rounded hover:bg-sky-100 cursor-pointer">
              Desktop
            </button>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.documents)} className="block w-full text-left pl-4 py-0.5 rounded hover:bg-sky-100 cursor-pointer">
              Downloads
            </button>
          </div>
          <div>
            <div className="text-[#1E395B] font-semibold px-1 mb-0.5">Libraries</div>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.documents)} className="block w-full text-left pl-4 py-0.5 rounded hover:bg-sky-100 cursor-pointer">
              Documents
            </button>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.pictures)} className="block w-full text-left pl-4 py-0.5 rounded hover:bg-sky-100 cursor-pointer">
              Pictures
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={() => ctrl.navigateTo(VFS_IDS.computer)}
              className={`flex items-center gap-1.5 w-full text-left px-1 py-0.5 rounded font-semibold cursor-pointer ${
                isRoot ? 'bg-sky-200/75 text-[#1E395B]' : 'text-[#1E395B] hover:bg-sky-100'
              }`}
            >
              <TinyPcSvg />
              <span>Computer</span>
            </button>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.rootC)} className="block w-full text-left pl-4 py-0.5 rounded hover:bg-sky-100 cursor-pointer">
              Local Disk (C:)
            </button>
            <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.rootD)} className="block w-full text-left pl-4 py-0.5 rounded hover:bg-sky-100 cursor-pointer">
              {spec?.opticalLabel || 'WIN7_DVD (D:)'}
            </button>
          </div>
          <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.recycle)} className="block w-full text-left px-1 py-0.5 rounded text-[#1E395B] hover:bg-sky-100 cursor-pointer">
            Recycle Bin
          </button>
        </div>
        }
      >

        <div
          className="flex-1 bg-white overflow-y-auto p-4"
          onClick={() => {
            ctrl.setSelectedId(null);
            setUsbSelected(false);
          }}
        >
          {isRoot ? (
            <div className="space-y-5">
              <div>
                <button type="button" onClick={() => setHddsOpen((v) => !v)} className="flex items-center gap-2 text-[#1E395B] font-semibold mb-2.5 cursor-pointer">
                  <span>{hddsOpen ? '▾' : '▸'} Hard Disk Drives ({hddCount})</span>
                  <span className="h-px w-48 bg-slate-200 inline-block" />
                </button>
                {hddsOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setUsbSelected(false);
                        ctrl.setSelectedId(VFS_IDS.rootC);
                      }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootC)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'C')}
                      className={`flex items-center gap-3 p-2 rounded border cursor-pointer transition-colors ${
                        ctrl.selectedId === VFS_IDS.rootC ? 'bg-sky-100/90 border-sky-400 shadow-inner' : 'border-transparent hover:bg-sky-50 hover:border-sky-200'
                      }`}
                    >
                      <AeroDriveSVG hasWinBadge size={46} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="font-medium truncate">Local Disk (C:)</div>
                        <AeroCapacityBar pct={spec?.cUsedPct ?? 36} />
                        <div className="text-[11px] text-slate-500">{spec?.cSummaryLabel ?? '78.4 GB free of 120 GB'}</div>
                      </div>
                    </div>
                    {spec?.hasHardDiskD && (
                      <div
                        onClick={(e) => { e.stopPropagation(); setUsbSelected(false); ctrl.setSelectedId(VFS_PARTITION_D_ID); }}
                        onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_D_ID)}
                        onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'D')}
                        className={`flex items-center gap-3 p-2 rounded border cursor-pointer transition-colors ${
                          ctrl.selectedId === VFS_PARTITION_D_ID ? 'bg-sky-100/90 border-sky-400 shadow-inner' : 'border-transparent hover:bg-sky-50 hover:border-sky-200'
                        }`}
                      >
                        <AeroDriveSVG size={46} />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="font-medium truncate">{spec.dDriveTitle}</div>
                          <AeroCapacityBar pct={spec.dUsedPct} />
                          <div className="text-[11px] text-slate-500">{spec.dSummaryLabel}</div>
                        </div>
                      </div>
                    )}
                    {spec?.hasHardDiskE && (
                      <div
                        onClick={(e) => { e.stopPropagation(); setUsbSelected(false); ctrl.setSelectedId(VFS_PARTITION_E_ID); }}
                        onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_E_ID)}
                        onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'E')}
                        className={`flex items-center gap-3 p-2 rounded border cursor-pointer transition-colors ${
                          ctrl.selectedId === VFS_PARTITION_E_ID ? 'bg-sky-100/90 border-sky-400 shadow-inner' : 'border-transparent hover:bg-sky-50 hover:border-sky-200'
                        }`}
                      >
                        <AeroDriveSVG size={46} />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="font-medium truncate">{spec.eDriveTitle}</div>
                          <AeroCapacityBar pct={spec.eUsedPct} />
                          <div className="text-[11px] text-slate-500">{spec.eSummaryLabel}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <button type="button" onClick={() => setRemOpen((v) => !v)} className="flex items-center gap-2 text-[#1E395B] font-semibold mb-2.5 cursor-pointer">
                  <span>{remOpen ? '▾' : '▸'} Devices with Removable Storage ({remCount})</span>
                  <span className="h-px w-36 bg-slate-200 inline-block" />
                </button>
                {remOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setUsbSelected(false);
                        ctrl.setSelectedId(VFS_IDS.rootD);
                      }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootD)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'F')}
                      className={`flex items-center gap-3 p-2 rounded border cursor-pointer ${
                        ctrl.selectedId === VFS_IDS.rootD ? 'bg-sky-100 border-sky-400' : 'border-transparent hover:bg-sky-50'
                      }`}
                    >
                      <OpticalDriveSVG size={46} modern />
                      <div>
                        <div className="font-medium">{spec?.opticalLabel || 'WIN7_DVD (F:)'}</div>
                        <div className="text-[11px] text-slate-500">DVD-RW · {spec?.opticalSizeLabel ?? '3.6 GB / 4.7 GB'}</div>
                      </div>
                    </div>
                    {spec?.hasUsbE && (
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          ctrl.setSelectedId(null);
                          setUsbSelected(true);
                        }}
                        onDoubleClick={() => ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel })}
                        onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'G')}
                        className={`flex items-center gap-3 p-2 rounded border cursor-pointer ${
                          usbSelected ? 'bg-sky-100 border-sky-400' : 'border-transparent hover:bg-sky-50'
                        }`}
                      >
                        <UsbDriveSVG size={44} />
                        <div>
                          <div className="font-medium">{spec.usbLabel}</div>
                          <div className="text-[11px] text-slate-500">Removable · {spec.usbSizeLabel}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            renderAeroFolderItems(ctrl)
          )}
        </div>
      </AdaptiveDrawerLayout>

      {/* Dynamic Windows 7 Bottom Details Pane */}
      <div
        data-testid="win7-details-pane"
        className="h-[54px] px-4 bg-[#F1F5FB] border-t border-[#D6E2F0] flex items-center gap-4 text-[11px]"
      >
        {usbSelected && spec?.hasUsbE ? (
          <UsbDriveSVG size={36} />
        ) : selectedNode?.id === VFS_IDS.rootD ? (
          <OpticalDriveSVG size={36} modern />
        ) : selectedNode?.kind === 'folder' ? (
          <EraSpecialFolderIcon era="7" folderKind={detectSpecialFolderKind(selectedNode)} size={34} />
        ) : selectedNode?.kind === 'file' ? (
          <EraFileIcon era="7" node={selectedNode} size={34} />
        ) : (
          <AeroDriveSVG hasWinBadge={ctrl.selectedId === VFS_IDS.rootC || isRoot} size={36} />
        )}
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-slate-900 truncate">
            {usbSelected && spec?.hasUsbE
              ? spec.usbLabel
              : selectedNode?.id === VFS_IDS.rootD
                ? spec?.opticalLabel
                : selectedNode
                  ? getDisplayName(selectedNode, '7')
                  : !isRoot && currentFolder
                    ? getDisplayName(currentFolder, '7')
                    : 'Computer'}
          </div>
          <div className="text-slate-600 truncate">
            {usbSelected && spec?.hasUsbE
              ? `Removable Disk · ${spec.usbSizeLabel}`
              : selectedNode?.id === VFS_IDS.rootC
                ? `${spec?.fileSystem ?? 'NTFS'} · ${spec?.cSummaryLabel}`
                : selectedNode?.id === VFS_IDS.rootD
                  ? `DVD-RW · ${spec?.opticalSizeLabel ?? '3.6 GB / 4.7 GB'}`
                  : selectedNode?.kind === 'file'
                    ? `${selectedNode.fileType || 'File'} · Size: ${formatBytes(getNodeSizeBytes(ctrl.nodes, selectedNode.id))} · Modified: ${new Date(selectedNode.modifiedAt || Date.now()).toLocaleDateString()}`
                    : selectedNode?.kind === 'folder'
                      ? 'File Folder'
                      : !isRoot
                        ? `${ctrl.items.length} item(s)`
                        : 'Windows 7 Ultimate · Memory: 8.00 GB'}
          </div>
        </div>
        {(usbSelected && spec?.hasUsbE) || selectedNode?.id === VFS_IDS.rootC ? (
          <div className="w-36 hidden sm:block">
            <AeroCapacityBar pct={usbSelected ? (spec?.usbUsedPct ?? 35) : (spec?.cUsedPct ?? 36)} />
          </div>
        ) : (
          <div className="ml-auto text-slate-600 hidden sm:block">Processor: Core i5-2500K 3.30 GHz</div>
        )}
      </div>
    </div>
  );
};
